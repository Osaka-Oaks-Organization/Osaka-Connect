import { NextResponse } from 'next/server';
import { extractPdfText, ocrPdfToBytes } from '@/lib/adobe-pdf';
import {
  extractPdfTextLocal,
  looksLikeScannedPdf,
} from '@/lib/pdf-local';
import {
  aggregateAmounts,
  appendTablesToText,
  parseAmountsFromText,
} from '@/domain/pdf-amounts';
import { parseDocumentIdentity } from '@/domain/document-identity';
import { runStatementPipeline } from '@/engine/pipeline';
import { firstPageHeaderTexts, type AdobeElement } from '@/engine/adobe-tables';
import { engineAvailable, engineExtract } from '@/lib/statement-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Mode = 'all' | 'auto' | 'local' | 'extract' | 'ocr' | 'both' | 'engine';

function mergeTextChunks(chunks: string[]): string {
  const kept: string[] = [];
  for (const chunk of chunks) {
    const next = chunk.replace(/\s+/g, ' ').trim();
    if (next.length < 8) continue;
    const already = kept.some(
      (prev) => prev.includes(next) || (next.includes(prev) && next.length < prev.length + 40),
    );
    if (already) continue;
    kept.push(chunk.trim());
  }
  return kept.join('\n\n');
}

/**
 * Upload PDF → every available reader (local, Adobe OCR, Extract, engine).
 * POST multipart/form-data: file=<pdf>, mode=all|auto|local|extract|ocr|both|engine
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get('file');
  const modeRaw = String(form.get('mode') ?? 'all');
  const allowed: Mode[] = ['all', 'auto', 'local', 'extract', 'ocr', 'both', 'engine'];
  const mode = (allowed.includes(modeRaw as Mode) ? modeRaw : 'all') as Mode;

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'file required' }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return NextResponse.json({ ok: false, error: 'PDF only' }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > 20 * 1024 * 1024) {
    return NextResponse.json({ ok: false, error: 'Max 20MB' }, { status: 400 });
  }

  const hasAdobe =
    Boolean(process.env.ADOBE_PDF_CLIENT_ID) &&
    Boolean(process.env.ADOBE_PDF_CLIENT_SECRET);

  try {
    let text = '';
    let tables: string[][] = [];
    let pageCount = 0;
    let pipeline: string[] = [];
    let ocrNote: string | undefined;
    let rawJson: unknown;
    let engine:
      | {
          pageCount?: number;
          pages?: unknown;
          text?: string;
        }
      | undefined;

    const useAll = mode === 'all';
    let engineText = '';

    const runEngine =
      useAll ||
      mode === 'engine' ||
      ((mode === 'auto' || mode === 'both') && Boolean(process.env.STATEMENT_ENGINE_URL));

    if (runEngine) {
      if (await engineAvailable()) {
        try {
          const sidecar = await engineExtract(bytes, file.name);
          engine = {
            pageCount: sidecar.pageCount,
            pages: sidecar.pages,
            text: sidecar.text,
          };
          engineText = sidecar.text ?? '';
          pipeline.push('engine:extract');
          if (mode === 'engine') {
            text = sidecar.text ?? '';
            pageCount = sidecar.pageCount ?? 0;
          }
        } catch (e) {
          pipeline.push(
            `engine:failed:${e instanceof Error ? e.message : 'error'}`,
          );
          if (mode === 'engine') {
            return NextResponse.json(
              {
                ok: false,
                error: e instanceof Error ? e.message : 'engine extract failed',
                pipeline,
              },
              { status: 502 },
            );
          }
        }
      } else if (mode === 'engine') {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Statement engine is not running. Start it with docker compose --profile engine up',
            pipeline,
          },
          { status: 503 },
        );
      } else if (useAll) {
        pipeline.push('engine:skipped-offline');
      }
    }

    // Local digital-PDF pass (unpdf) — fast, no credentials
    if (useAll || mode === 'auto' || mode === 'local' || mode === 'both') {
      try {
        const local = await extractPdfTextLocal(bytes);
        text = mergeTextChunks([text, local.text]);
        pageCount = local.pageCount || pageCount;
        pipeline.push('local:unpdf');
      } catch (e) {
        pipeline.push(
          `local:failed:${e instanceof Error ? e.message : 'error'}`,
        );
      }
    }

    const scanned = looksLikeScannedPdf(text, pageCount || 1);
    const runAdobeOcr =
      useAll || mode === 'ocr' || mode === 'both' || (mode === 'auto' && scanned);
    const runAdobeExtract =
      useAll ||
      mode === 'extract' ||
      mode === 'both' ||
      (mode === 'auto' && scanned);
    const needsAdobe = runAdobeOcr || runAdobeExtract;

    if (needsAdobe) {
      if (!hasAdobe) {
        if (!text && !engineText) {
          return NextResponse.json(
            {
              ok: false,
              error:
                'Scanned PDF needs Adobe OCR. Set ADOBE_PDF_CLIENT_ID / ADOBE_PDF_CLIENT_SECRET (or use a text PDF).',
              pipeline,
            },
            { status: 503 },
          );
        }
        pipeline.push('adobe:skipped-no-credentials');
      } else {
        let workBytes: Buffer = bytes;

        if (runAdobeOcr) {
          try {
            const ocr = await ocrPdfToBytes(workBytes, file.name);
            workBytes = Buffer.from(ocr.bytes);
            ocrNote = ocr.message;
            pipeline.push('adobe:ocr');
          } catch (e) {
            pipeline.push(
              `adobe:ocr-failed:${e instanceof Error ? e.message : 'error'}`,
            );
          }
        }

        if (runAdobeExtract) {
          try {
            const extracted = await extractPdfText(workBytes, file.name);
            tables = extracted.tables;
            rawJson = extracted.rawJson;
            text = mergeTextChunks([text, extracted.text]);
            pipeline.push('adobe:extract');
          } catch (e) {
            pipeline.push(
              `adobe:extract-failed:${e instanceof Error ? e.message : 'error'}`,
            );
          }
        }
      }
    }

    text = mergeTextChunks([engineText, text, appendTablesToText('', tables)]);
    const hits = parseAmountsFromText(text);
    const aggregate = aggregateAmounts(hits);
    const statement = runStatementPipeline(text, rawJson);
    const headerLines = rawJson
      ? firstPageHeaderTexts(rawJson as { elements?: AdobeElement[] })
      : [];
    const enginePages = engine?.pages;
    const engineFirstPage =
      Array.isArray(enginePages) &&
      enginePages[0] &&
      typeof enginePages[0] === 'object' &&
      enginePages[0] !== null &&
      'text' in enginePages[0]
        ? String((enginePages[0] as { text?: string }).text ?? '')
        : '';
    const identity = parseDocumentIdentity({
      text: [engineFirstPage, text].filter((chunk) => chunk.trim()).join('\n\n'),
      filename: file.name,
      headerLines,
    });

    return NextResponse.json({
      ok: true,
      filename: file.name,
      identity,
      pipeline,
      ocrNote,
      pageCount: pageCount || undefined,
      text,
      amounts: hits,
      aggregate: {
        count: aggregate.count,
        total: aggregate.total,
        byFlow: aggregate.byFlow,
        uniqueAmounts: aggregate.uniqueAmounts.slice(0, 40),
        uniqueDates: aggregate.uniqueDates,
      },
      elementCount: Array.isArray((rawJson as { elements?: unknown[] })?.elements)
        ? (rawJson as { elements: unknown[] }).elements.length
        : undefined,
      tableCount: tables.length || undefined,
      statement: {
        transactions: statement.transactions,
        reconcile: statement.reconcile,
        failureClass: statement.failureClass,
        headerFields: statement.headerFields,
        ladder: statement.ladder.map((r) => ({
          name: r.name,
          rung: r.rung,
          locality: r.locality,
        })),
      },
      engine: engine ?? undefined,
    });
  } catch (e) {
    console.error('[pdf/extract]', e);
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'PDF pipeline failed',
      },
      { status: 502 },
    );
  }
}

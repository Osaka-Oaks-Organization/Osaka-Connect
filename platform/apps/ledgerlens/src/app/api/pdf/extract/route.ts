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
import { runStatementPipeline } from '@/engine/pipeline';
import { engineAvailable, engineExtract } from '@/lib/statement-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Mode = 'auto' | 'local' | 'extract' | 'ocr' | 'both' | 'engine';

/**
 * Upload PDF → local extract and/or Adobe OCR + Extract → text + amount aggregator.
 * POST multipart/form-data: file=<pdf>, mode=auto|local|extract|ocr|both
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get('file');
  const mode = (String(form.get('mode') ?? 'auto') as Mode) || 'auto';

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

    // Optional Python sidecar. Skipped unless STATEMENT_ENGINE_URL is set
    // (or the caller asked for mode=engine). Does not replace local/Adobe.
    if (mode === 'engine' || ((mode === 'auto' || mode === 'both') && process.env.STATEMENT_ENGINE_URL)) {
      if (await engineAvailable()) {
        try {
          const sidecar = await engineExtract(bytes, file.name);
          engine = {
            pageCount: sidecar.pageCount,
            pages: sidecar.pages,
            text: sidecar.text,
          };
          pipeline.push('engine:extract');
          if (mode === 'engine') {
            text = sidecar.text ?? '';
            pageCount = sidecar.pageCount ?? 0;
          } else if (!text && sidecar.text) {
            text = sidecar.text;
            pageCount = sidecar.pageCount ?? pageCount;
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
      }
    }

    // 1) Local digital-PDF pass (unpdf) — fast, no credentials
    if (mode === 'auto' || mode === 'local' || mode === 'both') {
      try {
        const local = await extractPdfTextLocal(bytes);
        text = local.text;
        pageCount = local.pageCount;
        pipeline.push('local:unpdf');
      } catch (e) {
        pipeline.push(
          `local:failed:${e instanceof Error ? e.message : 'error'}`,
        );
      }
    }

    const needsAdobe =
      mode === 'extract' ||
      mode === 'ocr' ||
      mode === 'both' ||
      (mode === 'auto' && looksLikeScannedPdf(text, pageCount || 1));

    if (needsAdobe) {
      if (!hasAdobe) {
        if (!text) {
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

        if (
          mode === 'ocr' ||
          mode === 'both' ||
          (mode === 'auto' && looksLikeScannedPdf(text, pageCount || 1))
        ) {
          const ocr = await ocrPdfToBytes(workBytes, file.name);
          workBytes = Buffer.from(ocr.bytes);
          ocrNote = ocr.message;
          pipeline.push('adobe:ocr');
        }

        if (mode !== 'ocr') {
          const extracted = await extractPdfText(workBytes, file.name);
          if (extracted.text.trim().length >= text.trim().length) {
            text = extracted.text;
            tables = extracted.tables;
            rawJson = extracted.rawJson;
          } else if (extracted.text.trim()) {
            text = `${text}\n\n${extracted.text}`.trim();
            tables = extracted.tables;
            rawJson = extracted.rawJson;
          }
          pipeline.push('adobe:extract');
        }
      }
    }

    text = appendTablesToText(text, tables);
    const hits = parseAmountsFromText(text);
    const aggregate = aggregateAmounts(hits);
    const statement = runStatementPipeline(text, rawJson);

    return NextResponse.json({
      ok: true,
      filename: file.name,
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

import { NextResponse } from 'next/server';
import { extractPdfText, ocrPdfToBytes } from '@/lib/adobe-pdf';
import {
  creditReportNeedsOcr,
  extractPdfTextLocal,
  looksLikeCreditReportFilename,
  looksLikeScannedPdf,
} from '@/lib/pdf-local';
import {
  aggregateAmounts,
  appendTablesToText,
  parseAmountsFromText,
  parseRatesFromText,
  tagHitsWithDoc,
} from '@/domain/pdf-amounts';
import { requirePersonId } from '@/lib/plaid/session';
import { buildParseBundle } from '@/lib/parse-pipeline';
import { analyzeCreditReport } from '@/domain/credit-report';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
/** Vercel Pro / local — Adobe OCR of 100+ page credit reports needs several minutes. */
export const maxDuration = 800;

type Mode = 'auto' | 'local' | 'extract' | 'ocr' | 'both';

/**
 * Upload PDF → local extract and/or Adobe OCR + Extract → text + amount aggregator.
 * POST multipart/form-data: file=<pdf>, mode=auto|local|extract|ocr|both
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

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
  if (bytes.length > 25 * 1024 * 1024) {
    return NextResponse.json({ ok: false, error: 'Max 25MB' }, { status: 400 });
  }

  const hasAdobe =
    Boolean(process.env.ADOBE_PDF_CLIENT_ID) && Boolean(process.env.ADOBE_PDF_CLIENT_SECRET);

  try {
    let text = '';
    let tables: string[][] = [];
    let pageCount = 0;
    let pipeline: string[] = [];
    let ocrNote: string | undefined;
    let rawJson: unknown;

    // 1) Local digital-PDF pass (unpdf) — fast, no credentials
    if (mode === 'auto' || mode === 'local' || mode === 'both') {
      try {
        const local = await extractPdfTextLocal(bytes);
        text = local.text;
        pageCount = local.pageCount;
        pipeline.push('local:unpdf');
      } catch (e) {
        pipeline.push(`local:failed:${e instanceof Error ? e.message : 'error'}`);
      }
    }

    const forceCreditOcr =
      mode === 'auto' && creditReportNeedsOcr(text, file.name);
    const needsAdobe =
      mode === 'extract' ||
      mode === 'ocr' ||
      mode === 'both' ||
      (mode === 'auto' && looksLikeScannedPdf(text, pageCount || 1)) ||
      forceCreditOcr;

    if (forceCreditOcr) pipeline.push('credit:force-ocr');

    if (needsAdobe) {
      if (!hasAdobe) {
        if (!text || forceCreditOcr || looksLikeCreditReportFilename(file.name)) {
          return NextResponse.json(
            {
              ok: false,
              error:
                'This looks like a scanned credit-report PDF. Adobe OCR is required — set ADOBE_PDF_CLIENT_ID / ADOBE_PDF_CLIENT_SECRET, then re-upload. Large Equifax PDFs can take several minutes.',
              pipeline,
            },
            { status: 503 },
          );
        }
        pipeline.push('adobe:skipped-no-credentials');
      } else {
        let workBytes: Buffer = bytes;
        const runOcr =
          mode === 'ocr' ||
          mode === 'both' ||
          forceCreditOcr ||
          (mode === 'auto' && looksLikeScannedPdf(text, pageCount || 1));

        if (runOcr) {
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
    const hits = tagHitsWithDoc(parseAmountsFromText(text), file.name);
    const rates = tagHitsWithDoc(parseRatesFromText(text), file.name);
    const aggregate = aggregateAmounts(hits);
    pipeline.push('financial:classify');

    const bundle = buildParseBundle({
      personId,
      filename: file.name,
      mimeType: file.type || 'application/pdf',
      byteLength: bytes.length,
      pageCount: pageCount || null,
      text,
      amounts: hits,
      rates,
      pipeline,
      ocrNote,
    });
    pipeline.push(`classify:${bundle.meta.documentType}`);
    const creditAnalysis =
      bundle.meta.documentType === 'credit_report'
        ? analyzeCreditReport(text, file.name)
        : undefined;

    if (
      bundle.meta.documentType === 'credit_report' &&
      creditAnalysis &&
      creditAnalysis.tradelines.length === 0
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            text.replace(/\s+/g, '').length < 200
              ? 'OCR did not return usable text from this credit-report PDF. Confirm Adobe credentials, wait for OCR to finish (100+ page scans can take several minutes), then re-upload.'
              : 'Text was extracted, but no account/tradeline sections were recognized. Re-upload and let Adobe OCR finish, or confirm this is a full bureau credit report.',
          filename: file.name,
          pipeline,
          ocrNote,
          pageCount: pageCount || undefined,
          documentType: bundle.meta.documentType,
          bureau: creditAnalysis.bureau,
          warnings: creditAnalysis.warnings,
          textChars: text.length,
          textPreview: text.slice(0, 500),
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      ok: true,
      filename: file.name,
      pipeline,
      ocrNote,
      pageCount: pageCount || undefined,
      statementKind: bundle.meta.documentType,
      documentType: bundle.meta.documentType,
      institution: bundle.meta.institution,
      company: bundle.meta.company,
      companyConfidence: bundle.meta.companyConfidence,
      location: bundle.meta.location,
      locationLabel: bundle.locationLabel,
      merchants: bundle.meta.merchants,
      creditAnalysis,
      text,
      amounts: hits,
      rates,
      aggregate: {
        count: aggregate.count,
        total: aggregate.total,
        byFlow: aggregate.byFlow,
        uniqueAmounts: aggregate.uniqueAmounts.slice(0, 40),
      },
      /** Owner-retained metadata + classified fields/records */
      meta: bundle.meta,
      parseResult: bundle.result,
      descriptors: {
        reviewCount: bundle.descriptors.reviewCount,
        records: bundle.descriptors.records,
      },
      statementDetails: bundle.statementDetails,
      statement: bundle.statement,
      taxAnalysis: bundle.taxAnalysis,
      /** Pretty JSON for Processing tab / export */
      prettyJson: bundle.prettyJson,
      elementCount: Array.isArray((rawJson as { elements?: unknown[] })?.elements)
        ? (rawJson as { elements: unknown[] }).elements.length
        : undefined,
      tableCount: tables.length || undefined,
      tables: tables.slice(0, 100),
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

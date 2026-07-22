import { NextResponse } from 'next/server';
import { extractPdfText, ocrPdf } from '@/lib/adobe-pdf';
import { parseAmountsFromText } from '@/domain/finance';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Upload PDF → Adobe OCR (optional) + Extract → text + amount aggregator.
 * POST multipart/form-data: file=<pdf>, mode=extract|ocr|both
 */
export async function POST(req: Request) {
  if (!process.env.ADOBE_PDF_CLIENT_ID || !process.env.ADOBE_PDF_CLIENT_SECRET) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Set ADOBE_PDF_CLIENT_ID and ADOBE_PDF_CLIENT_SECRET in env (Adobe OAuth S2S). Rotate any key pasted in chat.',
      },
      { status: 503 },
    );
  }

  const form = await req.formData();
  const file = form.get('file');
  const mode = String(form.get('mode') ?? 'extract');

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

  try {
    let ocrNote: string | undefined;
    if (mode === 'ocr' || mode === 'both') {
      const ocr = await ocrPdf(bytes, file.name);
      ocrNote = ocr.message;
    }

    const { text, rawJson } = await extractPdfText(bytes, file.name);
    const amounts = parseAmountsFromText(text);

    return NextResponse.json({
      ok: true,
      filename: file.name,
      ocrNote,
      text,
      amounts,
      elementCount: Array.isArray((rawJson as { elements?: unknown[] })?.elements)
        ? (rawJson as { elements: unknown[] }).elements.length
        : undefined,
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

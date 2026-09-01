/**
 * Local PDF text extraction (digital PDFs) — no Adobe required.
 * Used as first pass / fallback before OCR.
 */

import { extractText, getDocumentProxy } from 'unpdf';

export async function extractPdfTextLocal(
  bytes: Buffer,
): Promise<{ text: string; pageCount: number }> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const normalized = (Array.isArray(text) ? text.join('\n\n') : String(text ?? ''))
    .replace(/\u0000/g, '')
    .trim();
  return { text: normalized, pageCount: totalPages };
}

/** Heuristic: scanned / image-heavy PDFs often yield almost no extractable text. */
export function looksLikeScannedPdf(text: string, pageCount: number): boolean {
  const compact = text.replace(/\s+/g, '');
  const minChars = Math.max(40, pageCount * 25);
  return compact.length < minChars;
}

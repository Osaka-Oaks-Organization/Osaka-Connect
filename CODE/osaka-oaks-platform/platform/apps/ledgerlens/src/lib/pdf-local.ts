/**
 * Local PDF text extraction (digital PDFs) — no Adobe required.
 * Used as first pass / fallback before OCR.
 */

import { extractText, getDocumentProxy } from 'unpdf';

export async function extractPdfTextLocal(
  bytes: Buffer,
): Promise<{ text: string; pageCount: number }> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  const normalized = (Array.isArray(text) ? text.join('\n') : String(text ?? ''))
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

/** Credit-report PDFs from AnnualCreditReport are often fully scanned images. */
export function looksLikeCreditReportFilename(filename: string): boolean {
  return /credit\s*report|equifax|experian|transunion|trans.?union|fico|annualcredit/i.test(
    filename,
  );
}

/** Need OCR when native text lacks account anchors — even if a few header chars exist. */
export function creditReportNeedsOcr(text: string, filename: string): boolean {
  if (!looksLikeCreditReportFilename(filename) && !/credit\s*report|equifax|experian|transunion/i.test(text.slice(0, 8000))) {
    return false;
  }
  const compact = text.replace(/\s+/g, '');
  if (compact.length < 200) return true;
  return !/account\s*(number|#|no\.?)|account\s+number\s+ending/i.test(text);
}

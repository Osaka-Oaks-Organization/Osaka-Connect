/**
 * Layered document models — do not dump every $ into one aggregator.
 *
 * Document → Statement/Report → Account/Tradeline → Line items → Insights
 * Always keep: what the PDF said · what the parser thinks · what the user confirmed.
 */

export type BoundingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SourceLocation = {
  documentId: string;
  pageNumber: number;
  rawText: string;
  boundingBox?: BoundingBox;
  coordinateSystem: 'normalized' | 'pdf_points' | 'pixels';
  extractionMethod: 'native_pdf' | 'ocr' | 'csv' | 'ofx' | 'manual' | 'hybrid';
  confidence: number;
  section?: string;
};

export type LayerReviewStatus =
  | 'unreviewed'
  | 'confirmed'
  | 'edited'
  | 'ignored'
  | 'flagged';

/** Normalized 0–1 box for zoom-safe highlights. */
export function toNormalizedBox(
  box: { x: number; y: number; width: number; height: number },
  pageWidth: number,
  pageHeight: number,
): BoundingBox {
  if (pageWidth <= 0 || pageHeight <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  return {
    x: box.x / pageWidth,
    y: box.y / pageHeight,
    width: box.width / pageWidth,
    height: box.height / pageHeight,
  };
}

export type FieldAuditTriple<T = unknown> = {
  rawValue?: T;
  parserValue?: T;
  confirmedValue?: T;
  reviewStatus: LayerReviewStatus;
  source?: SourceLocation;
};

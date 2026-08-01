import { classifyDocument, inferInstitution } from '../domain/document-classify';
import {
  toPrettyJson,
  uid,
  type DocumentOwnerMeta,
  type ParserId,
  type ParserResult,
  type ParserWarning,
} from '../domain/document-parse';
import {
  extractDescriptorCandidates,
  parseDescriptors,
} from '../domain/descriptor-parser';
import {
  buildParserAggregate,
  fieldsFromAmounts,
  fieldsFromRates,
  recordsFromFields,
} from '../domain/financial-classify';
import type { AmountHit, RateHit } from '../domain/pdf-amounts';

export type BuildParseBundleInput = {
  personId: string;
  filename: string;
  mimeType?: string;
  byteLength: number;
  pageCount?: number | null;
  text: string;
  amounts: AmountHit[];
  rates: RateHit[];
  pipeline: string[];
  ocrNote?: string;
};

export type ParseBundle = {
  meta: DocumentOwnerMeta;
  result: ParserResult;
  descriptors: ReturnType<typeof parseDescriptors>;
  /** Owner-exportable pretty JSON */
  prettyJson: string;
};

export function buildParseBundle(input: BuildParseBundleInput): ParseBundle {
  const { documentType, confidence } = classifyDocument(input.text, input.filename);
  const institution = inferInstitution(input.text, input.filename);

  const parsersUsed: ParserId[] = ['classifier', 'regex', 'financial'];
  if (input.pipeline.some((p) => p.includes('local'))) parsersUsed.unshift('native_pdf');
  if (input.pipeline.some((p) => p.includes('ocr'))) parsersUsed.push('ocr');
  if (input.pipeline.some((p) => p.includes('extract'))) parsersUsed.push('table');

  const amountFields = fieldsFromAmounts(input.amounts);
  const rateFields = fieldsFromRates(input.rates);
  const fields = [...amountFields, ...rateFields];
  const records = recordsFromFields(fields);

  const warnings: ParserWarning[] = [];
  if (documentType === 'unknown') {
    warnings.push({
      code: 'unclassified',
      message: 'Document type uncertain — routed to generic review parser',
      severity: 'warn',
    });
  }
  if (input.ocrNote) {
    warnings.push({
      code: 'ocr_note',
      message: input.ocrNote,
      severity: 'info',
    });
  }
  if (confidence < 0.5) {
    warnings.push({
      code: 'low_type_confidence',
      message: `Document classification confidence ${Math.round(confidence * 100)}%`,
      severity: 'warn',
    });
  }

  const descriptorLines = extractDescriptorCandidates(input.text);
  const descriptors = parseDescriptors(descriptorLines);
  if (descriptors.records.length) parsersUsed.push('descriptor', 'dictionary');

  const result: ParserResult = {
    documentType,
    confidence,
    institution,
    fields,
    records,
    warnings,
    aggregate: buildParserAggregate(fields, records),
  };

  const meta: DocumentOwnerMeta = {
    personId: input.personId,
    documentId: uid(),
    filename: input.filename,
    uploadedAt: new Date().toISOString(),
    retained: true,
    mimeType: input.mimeType ?? 'application/pdf',
    byteLength: input.byteLength,
    pageCount: input.pageCount ?? null,
    documentType,
    documentTypeConfidence: confidence,
    institution,
    parsersUsed: [...new Set(parsersUsed)],
    pipeline: input.pipeline,
  };

  const exportPayload = {
    meta,
    result: {
      documentType: result.documentType,
      confidence: result.confidence,
      institution: result.institution,
      aggregate: result.aggregate,
      warnings: result.warnings,
      fields: result.fields,
      records: result.records,
    },
    descriptors: {
      reviewCount: descriptors.reviewCount,
      records: descriptors.records,
    },
  };

  return {
    meta,
    result,
    descriptors,
    prettyJson: toPrettyJson(exportPayload),
  };
}

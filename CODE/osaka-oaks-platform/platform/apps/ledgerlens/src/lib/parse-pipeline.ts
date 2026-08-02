import { classifyDocument, inferInstitution } from '../domain/document-classify';
import {
  toPrettyJson,
  uid,
  type DocumentOwnerMeta,
  type ParserId,
  type ParserResult,
  type ParserWarning,
} from '../domain/document-parse';
import { extractDescriptorCandidates, parseDescriptors } from '../domain/descriptor-parser';
import {
  buildParserAggregate,
  fieldsFromAmounts,
  fieldsFromRates,
  recordsFromFields,
} from '../domain/financial-classify';
import { extractPartyLocation, formatPartyLocationLine } from '../domain/party-location';
import { parseStatementByCountry } from '../domain/statement-dispatch';
import type { AmountHit, RateHit } from '../domain/pdf-amounts';
import { parseStatementDetails } from '../domain/statement-details';
import { analyzeTaxDocument } from '../domain/tax-document';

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
  /** One-line company · location for Review / Overview */
  locationLabel: string;
  /** Owner-exportable pretty JSON */
  prettyJson: string;
  statementDetails: ReturnType<typeof parseStatementDetails>;
  statement: ReturnType<typeof parseStatementByCountry>;
  taxAnalysis: ReturnType<typeof analyzeTaxDocument> | null;
};

export function buildParseBundle(input: BuildParseBundleInput): ParseBundle {
  const { documentType, confidence } = classifyDocument(input.text, input.filename);
  const institution = inferInstitution(input.text, input.filename);
  const party = extractPartyLocation(input.text, input.filename, institution);

  const parsersUsed: ParserId[] = ['classifier', 'regex', 'financial', 'key_value'];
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
  if (!party.company) {
    warnings.push({
      code: 'company_missing',
      message: 'Company / institution not detected — confirm in Review',
      severity: 'warn',
    });
  }

  const descriptorLines = extractDescriptorCandidates(input.text);
  const descriptors = parseDescriptors(descriptorLines);
  const statementDetails = parseStatementDetails(input.text);
  const statement = parseStatementByCountry(input.text);
  const taxAnalysis = ['tax_form', 'receipt', 'invoice'].includes(documentType)
    ? analyzeTaxDocument(input.text)
    : null;
  if (descriptors.records.length) parsersUsed.push('descriptor', 'dictionary');

  const company = party.company ?? institution;
  const result: ParserResult = {
    documentType,
    confidence,
    institution: company,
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
    institution: company,
    company,
    companyConfidence: party.companyConfidence,
    location: {
      addressRaw: party.addressRaw,
      city: party.city,
      state: party.state,
      postal: party.postal,
    },
    merchants: party.merchants.map((m) => ({
      name: m.name,
      location: m.location,
      storeNumber: m.storeNumber,
      count: m.count,
      locationIsMerchantHq: m.locationIsMerchantHq,
    })),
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
    statementDetails,
    statement,
    taxAnalysis,
  };

  return {
    meta,
    result,
    descriptors,
    locationLabel: formatPartyLocationLine(party),
    prettyJson: toPrettyJson(exportPayload),
    statementDetails,
    statement,
    taxAnalysis,
  };
}

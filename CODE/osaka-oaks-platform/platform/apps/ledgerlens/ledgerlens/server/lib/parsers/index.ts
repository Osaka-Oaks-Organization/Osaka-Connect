/**
 * LedgerLens Parser System
 * 
 * Centralized export point for all document parsers.
 * 
 * Architecture:
 * Upload → Classification → Specialized Parser → Financial Normalization → Review → Ledger
 */

import { ParserRegistry } from './base-parser';
import { DocumentClassifier } from './document-classifier';
import { PDFParser } from './pdf-parser';
import { LoanStatementParser } from './loan-statement-parser';
import { CreditReportParser } from './credit-report-parser';

// Export all parser classes
export { BaseParser, ParserUtils, ParserRegistry } from './base-parser';
export { DocumentClassifier } from './document-classifier';
export { PDFParser } from './pdf-parser';
export { LoanStatementParser } from './loan-statement-parser';
export { CreditReportParser } from './credit-report-parser';

// Export types
export type {
  DocumentType,
  FinancialRecordType,
  ParserType,
  ExtractedField,
  BoundingBox,
  FinancialRecord,
  ParserWarning,
  ParserResult,
  FinancialDocument,
  DocumentParser,
} from './base-parser';

/**
 * Create and configure the default parser registry
 * 
 * Parser order matters:
 * 1. Classifier runs first to determine document type
 * 2. Specialized parsers (loan, bank statement, etc.)
 * 3. Generic parsers as fallback
 */
export function createDefaultRegistry(): ParserRegistry {
  const registry = new ParserRegistry();

  // Register parsers in priority order
  // Most specific parsers first, generic parsers last
  
  // Specialized financial document parsers
  registry.register(new CreditReportParser());
  registry.register(new LoanStatementParser());
  
  // Generic parsers (fallback)
  registry.register(new PDFParser());

  return registry;
}

/**
 * Convenience function: Parse a document using the default registry
 */
export async function parseDocument(document: any) {
  const registry = createDefaultRegistry();
  
  // First, classify the document
  const classifier = new DocumentClassifier();
  const classification = await classifier.parse(document);
  
  // Then parse with specialized parser
  const result = await registry.parseDocument(document);
  
  // Merge classification metadata
  return {
    ...result,
    documentType: classification.documentType,
    metadata: {
      ...result.metadata,
      ...classification.metadata,
      classificationConfidence: classification.confidence,
    },
  };
}

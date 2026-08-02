/**
 * Base parser interface and types for LedgerLens document parsing system
 * 
 * Architecture:
 * Upload → File Detection → Document Classification → Parser Pipeline → 
 * → Financial Classification → Validation → User Review → Ledger Records
 */

export type DocumentType =
  | 'bank_statement'
  | 'credit_card_statement'
  | 'loan_statement'
  | 'pay_stub'
  | 'credit_report'
  | 'tax_form'
  | 'invoice'
  | 'receipt'
  | 'utility_bill'
  | 'insurance_document'
  | 'investment_statement'
  | 'unknown';

export type FinancialRecordType =
  | 'income'
  | 'expense'
  | 'debt_balance'
  | 'account_balance'
  | 'payment'
  | 'interest_rate'
  | 'credit_limit'
  | 'minimum_payment'
  | 'fee'
  | 'tax'
  | 'asset_value'
  | 'unknown';

export type ParserType =
  | 'native_pdf'       // PDF.js text extraction
  | 'ocr'              // Tesseract/cloud OCR
  | 'layout_aware'     // LayoutLM, Donut
  | 'table'            // Camelot, Tabula, pdfplumber
  | 'key_value'        // Form field extraction
  | 'template'         // Institution-specific templates
  | 'regex'            // Pattern matching
  | 'nlp'              // NLP/semantic understanding
  | 'llm'              // LLM structured output
  | 'classification'   // Document type classification
  | 'transaction'      // Transaction list parsing
  | 'csv'              // CSV/spreadsheet
  | 'receipt'          // Receipt-specific
  | 'credit_report'    // Credit report-specific
  | 'generic';         // Fallback

export interface ExtractedField {
  name: string;
  value: string | number | null;
  type: FinancialRecordType;
  confidence: number;
  source: {
    page: number;
    boundingBox?: BoundingBox;
    rawText: string;
    parserType: ParserType;
  };
  candidates?: Array<{
    value: string | number;
    confidence: number;
    rawText: string;
  }>;
  needsReview: boolean;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FinancialRecord {
  id: string;
  type: FinancialRecordType;
  amount?: number;
  date?: string;
  description?: string;
  merchant?: string;
  category?: string;
  account?: string;
  metadata: Record<string, any>;
  confidence: number;
  needsReview: boolean;
  sourceFields: string[]; // IDs of ExtractedFields used
}

export interface ParserWarning {
  code: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
  field?: string;
}

export interface ParserResult {
  documentType: DocumentType;
  confidence: number;
  fields: ExtractedField[];
  records: FinancialRecord[];
  warnings: ParserWarning[];
  metadata: {
    parserType: ParserType;
    processingTime: number;
    pageCount?: number;
    institution?: string;
    accountNumber?: string;
    statementDate?: string;
  };
}

export interface FinancialDocument {
  id: string;
  filename: string;
  filepath: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
  metadata?: Record<string, any>;
}

/**
 * Base interface all parsers must implement
 */
export interface DocumentParser {
  /**
   * Parser identifier
   */
  readonly name: string;
  
  /**
   * Parser type
   */
  readonly type: ParserType;
  
  /**
   * Check if this parser can handle the document
   */
  supports(document: FinancialDocument): boolean | Promise<boolean>;
  
  /**
   * Parse the document and extract structured data
   */
  parse(document: FinancialDocument): Promise<ParserResult>;
  
  /**
   * Optional: Estimate confidence before full parsing
   */
  estimate?(document: FinancialDocument): Promise<number>;
}

/**
 * Parser registry for managing multiple specialized parsers
 */
export class ParserRegistry {
  private parsers: DocumentParser[] = [];

  register(parser: DocumentParser): void {
    this.parsers.push(parser);
  }

  async findParser(document: FinancialDocument): Promise<DocumentParser | null> {
    for (const parser of this.parsers) {
      if (await parser.supports(document)) {
        return parser;
      }
    }
    return null;
  }

  async parseDocument(document: FinancialDocument): Promise<ParserResult> {
    const parser = await this.findParser(document);
    
    if (!parser) {
      throw new Error(`No parser found for document: ${document.filename}`);
    }

    const startTime = Date.now();
    const result = await parser.parse(document);
    const processingTime = Date.now() - startTime;

    return {
      ...result,
      metadata: {
        ...result.metadata,
        processingTime,
      },
    };
  }

  getParsers(): DocumentParser[] {
    return [...this.parsers];
  }
}

/**
 * Abstract base class for parsers with common functionality
 */
export abstract class BaseParser implements DocumentParser {
  abstract readonly name: string;
  abstract readonly type: ParserType;
  
  abstract supports(document: FinancialDocument): boolean | Promise<boolean>;
  abstract parse(document: FinancialDocument): Promise<ParserResult>;

  protected createField(
    name: string,
    value: string | number | null,
    type: FinancialRecordType,
    confidence: number,
    source: ExtractedField['source'],
    needsReview: boolean = confidence < 0.85
  ): ExtractedField {
    return {
      name,
      value,
      type,
      confidence,
      source,
      needsReview,
    };
  }

  protected createRecord(
    type: FinancialRecordType,
    data: Partial<FinancialRecord>,
    confidence: number
  ): FinancialRecord {
    return {
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      confidence,
      needsReview: confidence < 0.85,
      sourceFields: [],
      metadata: {},
      ...data,
    };
  }

  protected createWarning(
    code: string,
    message: string,
    severity: 'info' | 'warning' | 'error' = 'warning',
    field?: string
  ): ParserWarning {
    return { code, message, severity, field };
  }
}

/**
 * Utility functions for common parsing tasks
 */
export class ParserUtils {
  /**
   * Extract currency values from text
   */
  static extractCurrency(text: string): Array<{ value: number; raw: string }> {
    const pattern = /\$[\d,]+\.\d{2}/g;
    const matches = text.match(pattern) || [];
    return matches.map(raw => ({
      raw,
      value: parseFloat(raw.replace(/[$,]/g, '')),
    }));
  }

  /**
   * Extract percentage values from text
   */
  static extractPercentage(text: string): Array<{ value: number; raw: string }> {
    const pattern = /\d{1,2}\.\d{1,3}\s?%/g;
    const matches = text.match(pattern) || [];
    return matches.map(raw => ({
      raw,
      value: parseFloat(raw.replace('%', '')),
    }));
  }

  /**
   * Extract dates in various formats
   */
  static extractDates(text: string): Array<{ value: string; raw: string; format: string }> {
    const results: Array<{ value: string; raw: string; format: string }> = [];
    
    // MM/DD/YYYY or MM-DD-YYYY
    const usDatePattern = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g;
    let match;
    while ((match = usDatePattern.exec(text)) !== null) {
      const [raw, month, day, year] = match;
      results.push({
        raw,
        value: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
        format: 'MM/DD/YYYY',
      });
    }
    
    // YYYY-MM-DD
    const isoDatePattern = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
    while ((match = isoDatePattern.exec(text)) !== null) {
      results.push({
        raw: match[0],
        value: match[0],
        format: 'YYYY-MM-DD',
      });
    }
    
    return results;
  }

  /**
   * Extract account numbers (various formats)
   */
  static extractAccountNumbers(text: string): string[] {
    const patterns = [
      /(?:Account|Acct|Loan)\s*(?:Number|No\.?|#)[:\s]+([A-Z0-9-]{6,20})/gi,
      /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, // Credit card format
    ];
    
    const results: string[] = [];
    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        results.push(...matches.map(m => m.trim()));
      }
    }
    
    return [...new Set(results)];
  }

  /**
   * Normalize merchant/institution names
   */
  static normalizeName(name: string): string {
    return name
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\b(inc|llc|corp|ltd|co)\b\.?/gi, '')
      .trim();
  }

  /**
   * Calculate confidence score based on multiple factors
   */
  static calculateConfidence(factors: {
    textQuality?: number;
    patternMatch?: number;
    contextMatch?: number;
    validation?: number;
  }): number {
    const weights = {
      textQuality: 0.2,
      patternMatch: 0.3,
      contextMatch: 0.3,
      validation: 0.2,
    };
    
    let total = 0;
    let weightSum = 0;
    
    for (const [key, value] of Object.entries(factors)) {
      if (value !== undefined) {
        total += value * weights[key as keyof typeof weights];
        weightSum += weights[key as keyof typeof weights];
      }
    }
    
    return weightSum > 0 ? total / weightSum : 0.5;
  }
}

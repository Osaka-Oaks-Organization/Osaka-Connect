import { BaseParser, DocumentType, FinancialDocument, ParserResult, ParserType } from './base-parser';
import { readFile } from 'fs/promises';
import { extractFullInstitutionInfo } from './institution-extractor';

/**
 * Document Classification Parser
 * 
 * Identifies the type of financial document before extraction.
 * This runs FIRST in the pipeline to route documents to specialized parsers.
 * 
 * Classification can use:
 * - Filename patterns
 * - First-page text keywords
 * - Document structure
 * - Institution detection
 * - Machine learning (future)
 */
export class DocumentClassifier extends BaseParser {
  readonly name = 'Document Classifier';
  readonly type: ParserType = 'classification';

  supports(document: FinancialDocument): boolean {
    // Classifier supports all documents
    return true;
  }

  async parse(document: FinancialDocument): Promise<ParserResult> {
    const startTime = Date.now();
    
    try {
      // Read first page or first 2KB of text
      const buffer = await readFile(document.filepath);
      const preview = buffer.toString('utf-8', 0, Math.min(2000, buffer.length));
      const lowerPreview = preview.toLowerCase();
      
      // Check filename
      const filename = document.filename.toLowerCase();
      
      const classification = this.classify(filename, lowerPreview);
      
      // Extract institution and location information
      const institutionInfo = extractFullInstitutionInfo(preview);
      
      return {
        documentType: classification.type,
        confidence: classification.confidence,
        fields: [],
        records: [],
        warnings: classification.confidence < 0.7 ? [
          this.createWarning(
            'LOW_CONFIDENCE_CLASSIFICATION',
            `Document type detected with low confidence: ${classification.type}`,
            'warning'
          ),
        ] : [],
        metadata: {
          parserType: this.type,
          processingTime: Date.now() - startTime,
          institution: institutionInfo?.name || classification.institution,
          institutionNormalized: institutionInfo?.normalizedName,
          location: institutionInfo?.location,
          contact: institutionInfo?.contact,
          identifiers: institutionInfo?.identifiers,
          classificationMethod: classification.method,
        },
      };
    } catch (error: any) {
      return {
        documentType: 'unknown',
        confidence: 0,
        fields: [],
        records: [],
        warnings: [
          this.createWarning(
            'CLASSIFICATION_ERROR',
            `Failed to classify document: ${error.message}`,
            'error'
          ),
        ],
        metadata: {
          parserType: this.type,
          processingTime: Date.now() - startTime,
        },
      };
    }
  }

  private classify(filename: string, text: string): {
    type: DocumentType;
    confidence: number;
    method: string;
    institution?: string;
  } {
    // Loan Statement Detection
    if (this.isLoanStatement(filename, text)) {
      return {
        type: 'loan_statement',
        confidence: 0.9,
        method: 'keyword_matching',
        institution: this.detectInstitution(text),
      };
    }

    // Bank Statement Detection
    if (this.isBankStatement(filename, text)) {
      return {
        type: 'bank_statement',
        confidence: 0.88,
        method: 'keyword_matching',
        institution: this.detectInstitution(text),
      };
    }

    // Credit Card Statement Detection
    if (this.isCreditCardStatement(filename, text)) {
      return {
        type: 'credit_card_statement',
        confidence: 0.87,
        method: 'keyword_matching',
        institution: this.detectInstitution(text),
      };
    }

    // Pay Stub Detection
    if (this.isPayStub(filename, text)) {
      return {
        type: 'pay_stub',
        confidence: 0.85,
        method: 'keyword_matching',
      };
    }

    // Invoice/Receipt Detection
    if (this.isInvoiceOrReceipt(filename, text)) {
      return {
        type: 'invoice',
        confidence: 0.80,
        method: 'keyword_matching',
      };
    }

    // Utility Bill Detection
    if (this.isUtilityBill(filename, text)) {
      return {
        type: 'utility_bill',
        confidence: 0.82,
        method: 'keyword_matching',
      };
    }

    // Credit Report Detection
    if (this.isCreditReport(filename, text)) {
      return {
        type: 'credit_report',
        confidence: 0.9,
        method: 'keyword_matching',
      };
    }

    // Tax Form Detection
    if (this.isTaxForm(filename, text)) {
      return {
        type: 'tax_form',
        confidence: 0.92,
        method: 'pattern_matching',
      };
    }

    // Investment Statement Detection
    if (this.isInvestmentStatement(filename, text)) {
      return {
        type: 'investment_statement',
        confidence: 0.84,
        method: 'keyword_matching',
        institution: this.detectInstitution(text),
      };
    }

    // Insurance Document Detection
    if (this.isInsuranceDocument(filename, text)) {
      return {
        type: 'insurance_document',
        confidence: 0.81,
        method: 'keyword_matching',
      };
    }

    // Default: Unknown
    return {
      type: 'unknown',
      confidence: 0.3,
      method: 'none',
    };
  }

  private isLoanStatement(filename: string, text: string): boolean {
    const filenameKeywords = ['loan', 'mortgage', 'auto', 'vehicle', 'student'];
    const textKeywords = [
      'loan statement',
      'loan number',
      'remaining balance',
      'principal balance',
      'interest rate',
      'monthly payment',
      'payment due',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return filenameMatch || textMatches >= 3;
  }

  private isBankStatement(filename: string, text: string): boolean {
    const filenameKeywords = ['statement', 'checking', 'savings', 'account'];
    const textKeywords = [
      'account statement',
      'checking account',
      'savings account',
      'beginning balance',
      'ending balance',
      'deposits',
      'withdrawals',
      'transactions',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 4;
  }

  private isCreditCardStatement(filename: string, text: string): boolean {
    const filenameKeywords = ['credit', 'card', 'visa', 'mastercard', 'amex'];
    const textKeywords = [
      'credit card',
      'card number',
      'credit limit',
      'available credit',
      'minimum payment',
      'payment due date',
      'purchases',
      'payments',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 4;
  }

  private isPayStub(filename: string, text: string): boolean {
    const filenameKeywords = ['paystub', 'pay_stub', 'payroll', 'earnings'];
    const textKeywords = [
      'pay period',
      'gross pay',
      'net pay',
      'year to date',
      'ytd',
      'federal tax',
      'fica',
      'social security',
      'medicare',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 4;
  }

  private isInvoiceOrReceipt(filename: string, text: string): boolean {
    const filenameKeywords = ['invoice', 'receipt', 'bill', 'order'];
    const textKeywords = [
      'invoice',
      'receipt',
      'subtotal',
      'tax',
      'total',
      'amount due',
      'payment',
      'items',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 3;
  }

  private isUtilityBill(filename: string, text: string): boolean {
    const filenameKeywords = ['utility', 'electric', 'gas', 'water', 'internet', 'phone'];
    const textKeywords = [
      'utility',
      'electric',
      'electricity',
      'gas',
      'water',
      'kwh',
      'usage',
      'meter',
      'service charge',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 3;
  }

  private isCreditReport(filename: string, text: string): boolean {
    const filenameKeywords = ['credit', 'report', 'score', 'equifax', 'experian', 'transunion'];
    const textKeywords = [
      'credit report',
      'credit score',
      'fico',
      'vantagescore',
      'credit bureau',
      'trade lines',
      'inquiries',
      'public records',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 4;
  }

  private isTaxForm(filename: string, text: string): boolean {
    const filenameKeywords = ['w2', 'w-2', '1099', '1040', 'tax'];
    const textKeywords = [
      'form w-2',
      'form 1099',
      'form 1040',
      'tax return',
      'irs',
      'internal revenue service',
      'federal income',
      'taxable income',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 3;
  }

  private isInvestmentStatement(filename: string, text: string): boolean {
    const filenameKeywords = ['investment', 'brokerage', '401k', 'ira', 'portfolio'];
    const textKeywords = [
      'investment',
      'portfolio',
      'securities',
      'stocks',
      'bonds',
      'mutual funds',
      'account value',
      'total assets',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 3;
  }

  private isInsuranceDocument(filename: string, text: string): boolean {
    const filenameKeywords = ['insurance', 'policy', 'coverage', 'premium'];
    const textKeywords = [
      'insurance',
      'policy',
      'coverage',
      'premium',
      'deductible',
      'insured',
      'beneficiary',
      'claim',
    ];

    const filenameMatch = filenameKeywords.some(kw => filename.includes(kw));
    const textMatches = textKeywords.filter(kw => text.includes(kw)).length;

    return (filenameMatch && textMatches >= 2) || textMatches >= 3;
  }

  private detectInstitution(text: string): string | undefined {
    const institutions = [
      { name: 'Navy Federal Credit Union', patterns: ['nfcu', 'navy federal'] },
      { name: 'Wells Fargo', patterns: ['wells fargo'] },
      { name: 'Chase', patterns: ['jpmorgan chase', 'chase bank'] },
      { name: 'Bank of America', patterns: ['bank of america', 'bofa'] },
      { name: 'Citibank', patterns: ['citibank', 'citi'] },
      { name: 'Capital One', patterns: ['capital one'] },
      { name: 'American Express', patterns: ['american express', 'amex'] },
      { name: 'Discover', patterns: ['discover'] },
      { name: 'USAA', patterns: ['usaa'] },
      { name: 'Ally Bank', patterns: ['ally bank'] },
    ];

    for (const inst of institutions) {
      for (const pattern of inst.patterns) {
        if (text.includes(pattern)) {
          return inst.name;
        }
      }
    }

    return undefined;
  }
}

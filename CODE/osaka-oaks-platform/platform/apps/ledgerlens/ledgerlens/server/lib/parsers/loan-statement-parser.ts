import { BaseParser, FinancialDocument, ParserResult, ParserType } from './base-parser';
import { readFile } from 'fs/promises';

/**
 * Loan Statement Parser
 * 
 * Specialized parser for loan statements (auto loans, personal loans, mortgages, student loans).
 * Extracts key fields like:
 * - Loan number
 * - Remaining balance
 * - Interest rate
 * - Monthly payment
 * - Payment due date
 * - Principal/interest breakdown
 * - Escrow (if mortgage)
 */
export class LoanStatementParser extends BaseParser {
  readonly name = 'Loan Statement Parser';
  readonly type: ParserType = 'template';

  private loanKeywords = [
    'loan statement',
    'loan number',
    'remaining balance',
    'principal balance',
    'interest rate',
    'apr',
    'monthly payment',
    'payment due',
    'payoff amount',
  ];

  async supports(document: FinancialDocument): Promise<boolean> {
    try {
      const buffer = await readFile(document.filepath);
      const text = buffer.toString('utf-8', 0, Math.min(2000, buffer.length));
      const lowerText = text.toLowerCase();

      // Check if document contains loan-specific keywords
      const matchCount = this.loanKeywords.filter(keyword => 
        lowerText.includes(keyword)
      ).length;

      return matchCount >= 3; // Needs at least 3 loan keywords
    } catch {
      return false;
    }
  }

  async parse(document: FinancialDocument): Promise<ParserResult> {
    const startTime = Date.now();
    
    try {
      const buffer = await readFile(document.filepath);
      const text = buffer.toString('utf-8');

      const fields = [];
      const records = [];

      // Extract loan number
      const loanNumber = this.extractLoanNumber(text);
      if (loanNumber) {
        fields.push(
          this.createField(
            'loan_number',
            loanNumber.value,
            'unknown',
            loanNumber.confidence,
            {
              page: 1,
              rawText: loanNumber.raw,
              parserType: this.type,
            }
          )
        );
      }

      // Extract remaining balance
      const balance = this.extractBalance(text);
      if (balance) {
        fields.push(
          this.createField(
            'remaining_balance',
            balance.value,
            'debt_balance',
            balance.confidence,
            {
              page: 1,
              rawText: balance.raw,
              parserType: this.type,
            }
          )
        );

        // Create financial record for balance
        records.push(
          this.createRecord(
            'debt_balance',
            {
              amount: balance.value,
              description: 'Remaining Loan Balance',
              metadata: {
                loanNumber: loanNumber?.value,
              },
            },
            balance.confidence
          )
        );
      }

      // Extract interest rate
      const interestRate = this.extractInterestRate(text);
      if (interestRate) {
        fields.push(
          this.createField(
            'interest_rate',
            interestRate.value,
            'interest_rate',
            interestRate.confidence,
            {
              page: 1,
              rawText: interestRate.raw,
              parserType: this.type,
            }
          )
        );

        records.push(
          this.createRecord(
            'interest_rate',
            {
              amount: interestRate.value,
              description: 'Annual Percentage Rate',
              metadata: {
                loanNumber: loanNumber?.value,
              },
            },
            interestRate.confidence
          )
        );
      }

      // Extract monthly payment
      const monthlyPayment = this.extractMonthlyPayment(text);
      if (monthlyPayment) {
        fields.push(
          this.createField(
            'monthly_payment',
            monthlyPayment.value,
            'payment',
            monthlyPayment.confidence,
            {
              page: 1,
              rawText: monthlyPayment.raw,
              parserType: this.type,
            }
          )
        );

        records.push(
          this.createRecord(
            'payment',
            {
              amount: monthlyPayment.value,
              description: 'Monthly Payment Amount',
              metadata: {
                loanNumber: loanNumber?.value,
                frequency: 'monthly',
              },
            },
            monthlyPayment.confidence
          )
        );
      }

      // Extract payment due date
      const dueDate = this.extractDueDate(text);
      if (dueDate) {
        fields.push(
          this.createField(
            'payment_due_date',
            dueDate.value,
            'unknown',
            dueDate.confidence,
            {
              page: 1,
              rawText: dueDate.raw,
              parserType: this.type,
            }
          )
        );
      }

      // Detect institution
      const institution = this.detectInstitution(text);

      return {
        documentType: 'loan_statement',
        confidence: 0.85,
        fields,
        records,
        warnings: [],
        metadata: {
          parserType: this.type,
          processingTime: Date.now() - startTime,
          institution,
          accountNumber: loanNumber?.value,
          statementDate: dueDate?.value,
        },
      };
    } catch (error: any) {
      return {
        documentType: 'loan_statement',
        confidence: 0,
        fields: [],
        records: [],
        warnings: [
          this.createWarning(
            'PARSE_ERROR',
            `Failed to parse loan statement: ${error.message}`,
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

  private extractLoanNumber(text: string): { value: string; raw: string; confidence: number } | null {
    const patterns = [
      /(?:Loan|Account)\s*(?:Number|No\.?|#)[:\s]+([A-Z0-9-]{6,20})/i,
      /Loan\s*#?\s*([0-9-]{6,20})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          value: match[1].trim(),
          raw: match[0],
          confidence: 0.9,
        };
      }
    }

    return null;
  }

  private extractBalance(text: string): { value: number; raw: string; confidence: number } | null {
    const patterns = [
      /(?:Remaining|Principal|Current|Outstanding)\s+Balance[:\s]+\$?([\d,]+\.\d{2})/i,
      /Balance[:\s]+\$?([\d,]+\.\d{2})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          value: parseFloat(match[1].replace(/,/g, '')),
          raw: match[0],
          confidence: 0.88,
        };
      }
    }

    return null;
  }

  private extractInterestRate(text: string): { value: number; raw: string; confidence: number } | null {
    const patterns = [
      /(?:Interest\s+Rate|APR)[:\s]+([\d.]+)\s*%/i,
      /([\d.]+)\s*%\s*(?:Interest|APR)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          value: parseFloat(match[1]),
          raw: match[0],
          confidence: 0.85,
        };
      }
    }

    return null;
  }

  private extractMonthlyPayment(text: string): { value: number; raw: string; confidence: number } | null {
    const patterns = [
      /(?:Monthly|Regular)\s+Payment[:\s]+\$?([\d,]+\.\d{2})/i,
      /Payment\s+Amount[:\s]+\$?([\d,]+\.\d{2})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          value: parseFloat(match[1].replace(/,/g, '')),
          raw: match[0],
          confidence: 0.87,
        };
      }
    }

    return null;
  }

  private extractDueDate(text: string): { value: string; raw: string; confidence: number } | null {
    const patterns = [
      /(?:Payment\s+)?Due\s+Date[:\s]+(\d{1,2}[/-]\d{1,2}[/-]\d{4})/i,
      /Due[:\s]+(\w+\s+\d{1,2},\s+\d{4})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          value: match[1],
          raw: match[0],
          confidence: 0.82,
        };
      }
    }

    return null;
  }

  private detectInstitution(text: string): string | undefined {
    const institutions = [
      { name: 'Navy Federal Credit Union', patterns: ['NFCU', 'Navy Federal'] },
      { name: 'Wells Fargo', patterns: ['Wells Fargo'] },
      { name: 'Chase', patterns: ['JPMorgan Chase', 'Chase Bank'] },
      { name: 'Bank of America', patterns: ['Bank of America', 'BofA'] },
      { name: 'Ally Bank', patterns: ['Ally Bank', 'Ally Financial'] },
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

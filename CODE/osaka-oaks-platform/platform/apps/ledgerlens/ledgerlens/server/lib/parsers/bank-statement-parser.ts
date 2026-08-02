import { readFileSync } from 'fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';

interface ParsedTransaction {
  date: string; // ISO format
  description: string;
  merchant?: string;
  transactionType?: 'POS_DEBIT' | 'ATM' | 'ACH' | 'DEPOSIT' | 'TRANSFER' | 'FEE' | 'OTHER';
  amount: number; // Negative for debits, positive for credits
  balance: number;
  rawText: string;
}

interface BankStatementResult {
  institutionName: string;
  accountNumber: string;
  accountType: 'checking' | 'savings' | 'credit' | 'unknown';
  statementPeriod: {
    startDate: string;
    endDate: string;
  };
  beginningBalance?: number;
  endingBalance?: number;
  transactions: ParsedTransaction[];
  rawPages: string[];
}

export class BankStatementParser {
  private readonly INSTITUTION_PATTERNS = {
    chase: /chase|jpmorgan/i,
    bofa: /bank of america/i,
    wells_fargo: /wells fargo/i,
    citi: /citibank|citi\s/i,
    usaa: /usaa/i,
    capital_one: /capital one/i,
  };

  private readonly TRANSACTION_TYPE_PATTERNS = {
    POS_DEBIT: /POS Debit|Debit Card|Purchase|Point of Sale/i,
    ATM: /ATM|Withdrawal|Cash/i,
    ACH: /ACH|Direct Deposit|Electronic|Transfer/i,
    DEPOSIT: /Deposit|Credit/i,
    TRANSFER: /Transfer|Xfer/i,
    FEE: /Fee|Charge|Service/i,
  };

  async parse(filePath: string): Promise<BankStatementResult> {
    // Read PDF file
    const pdfBuffer = readFileSync(filePath);
    const pdfData = new Uint8Array(pdfBuffer);

    // Load PDF document
    const loadingTask = pdfjsLib.getDocument({ data: pdfData });
    const pdfDocument = await loadingTask.promise;

    // Extract text from all pages
    const rawPages: string[] = [];
    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      rawPages.push(pageText);
    }

    const fullText = rawPages.join('\n');

    // Parse metadata
    const institutionName = this.detectInstitution(fullText);
    const accountNumber = this.extractAccountNumber(fullText);
    const accountType = this.detectAccountType(fullText);
    const statementPeriod = this.extractStatementPeriod(fullText);
    const balances = this.extractBalances(fullText);

    // Parse transactions
    const transactions = this.extractTransactions(fullText, rawPages);

    return {
      institutionName,
      accountNumber,
      accountType,
      statementPeriod,
      beginningBalance: balances.beginning,
      endingBalance: balances.ending,
      transactions,
      rawPages,
    };
  }

  private detectInstitution(text: string): string {
    for (const [name, pattern] of Object.entries(this.INSTITUTION_PATTERNS)) {
      if (pattern.test(text)) {
        return name.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
      }
    }
    return 'Unknown';
  }

  private extractAccountNumber(text: string): string {
    // Look for account number patterns
    const patterns = [
      /Account\s*(?:Number|#)?\s*:?\s*(\d{4,})/i,
      /Account\s*ending\s*in\s*(\d{4})/i,
      /\*+(\d{4})/,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return 'Unknown';
  }

  private detectAccountType(text: string): 'checking' | 'savings' | 'credit' | 'unknown' {
    if (/checking/i.test(text)) return 'checking';
    if (/savings/i.test(text)) return 'savings';
    if (/credit/i.test(text)) return 'credit';
    return 'unknown';
  }

  private extractStatementPeriod(text: string): { startDate: string; endDate: string } {
    // Look for date ranges
    const rangePatterns = [
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*(?:to|through|-)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
      /Statement Period:\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*-\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    ];

    for (const pattern of rangePatterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          startDate: this.normalizeDate(match[1]),
          endDate: this.normalizeDate(match[2]),
        };
      }
    }

    // Fallback: use current month
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return {
      startDate: firstDay.toISOString().split('T')[0],
      endDate: lastDay.toISOString().split('T')[0],
    };
  }

  private extractBalances(text: string): { beginning?: number; ending?: number } {
    const beginningPattern = /Beginning\s+Balance[:\s]*\$?([\d,]+\.?\d*)/i;
    const endingPattern = /Ending\s+Balance[:\s]*\$?([\d,]+\.?\d*)/i;

    const beginningMatch = text.match(beginningPattern);
    const endingMatch = text.match(endingPattern);

    return {
      beginning: beginningMatch ? parseFloat(beginningMatch[1].replace(/,/g, '')) : undefined,
      ending: endingMatch ? parseFloat(endingMatch[1].replace(/,/g, '')) : undefined,
    };
  }

  private extractTransactions(fullText: string, pages: string[]): ParsedTransaction[] {
    const transactions: ParsedTransaction[] = [];

    // Chase-specific pattern (from the screenshot)
    // Format: MM DD Description Amount Balance
    // Example: 11 14 ATM Fee Withdrawal 11-13-25 Chase Georgetown TX 1.00- 1,243.58

    const chasePattern = /(\d{1,2})\s+(\d{1,2})\s+([^\d\-]+?)\s+([\d,]+\.\d{2})[\-\+]?\s+([\d,]+\.\d{2})/g;

    let match;
    while ((match = chasePattern.exec(fullText)) !== null) {
      const [, month, day, description, amountStr, balanceStr] = match;

      // Determine if debit or credit based on description or amount position
      const isDebit = description.toLowerCase().includes('debit') ||
                     description.toLowerCase().includes('withdrawal') ||
                     description.toLowerCase().includes('fee') ||
                     description.toLowerCase().includes('purchase');

      const amount = parseFloat(amountStr.replace(/,/g, ''));
      const balance = parseFloat(balanceStr.replace(/,/g, ''));

      // Extract year from statement period (assuming current year)
      const year = new Date().getFullYear();
      const date = new Date(year, parseInt(month) - 1, parseInt(day));

      // Detect transaction type
      const transactionType = this.detectTransactionType(description);

      // Extract merchant name
      const merchant = this.extractMerchant(description);

      transactions.push({
        date: date.toISOString().split('T')[0],
        description: description.trim(),
        merchant,
        transactionType,
        amount: isDebit ? -amount : amount,
        balance,
        rawText: match[0],
      });
    }

    // Alternative pattern: Try line-by-line parsing
    if (transactions.length === 0) {
      for (const page of pages) {
        const lines = page.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          
          // Look for date patterns at the start of line
          const dateMatch = line.match(/^(\d{1,2})\s+(\d{1,2})\s+/);
          if (dateMatch) {
            const restOfLine = line.substring(dateMatch[0].length);
            const parts = restOfLine.split(/\s+/);
            
            if (parts.length >= 3) {
              const amountIndex = parts.findIndex(p => /^\d+\.\d{2}[\-\+]?$/.test(p));
              if (amountIndex !== -1) {
                const description = parts.slice(0, amountIndex).join(' ');
                const amountStr = parts[amountIndex].replace(/[\-\+]/g, '');
                const balanceStr = parts[amountIndex + 1]?.replace(/,/g, '') || '0';

                const year = new Date().getFullYear();
                const date = new Date(year, parseInt(dateMatch[1]) - 1, parseInt(dateMatch[2]));

                const transactionType = this.detectTransactionType(description);
                const merchant = this.extractMerchant(description);
                const isDebit = description.toLowerCase().includes('debit') ||
                               description.toLowerCase().includes('withdrawal');

                transactions.push({
                  date: date.toISOString().split('T')[0],
                  description: description.trim(),
                  merchant,
                  transactionType,
                  amount: isDebit ? -parseFloat(amountStr) : parseFloat(amountStr),
                  balance: parseFloat(balanceStr),
                  rawText: line,
                });
              }
            }
          }
        }
      }
    }

    return transactions;
  }

  private detectTransactionType(description: string): ParsedTransaction['transactionType'] {
    for (const [type, pattern] of Object.entries(this.TRANSACTION_TYPE_PATTERNS)) {
      if (pattern.test(description)) {
        return type as ParsedTransaction['transactionType'];
      }
    }
    return 'OTHER';
  }

  private extractMerchant(description: string): string {
    // Remove transaction type prefixes
    let merchant = description
      .replace(/^(POS Debit|ATM|ACH|Deposit|Transfer|Fee)\s*[-:]?\s*/i, '')
      .trim();

    // Remove common suffixes (card numbers, dates, etc.)
    merchant = merchant
      .replace(/\s+\d{2}[-\/]\d{2}[-\/]\d{2,4}.*$/i, '') // Remove dates
      .replace(/\s+Card \d+.*$/i, '') // Remove "Card 1685"
      .replace(/\s+Transaction \d+.*$/i, '') // Remove "Transaction 11-13-25"
      .replace(/\s+#\d+.*$/i, '') // Remove store numbers at end
      .trim();

    // Extract first significant part (usually the merchant name)
    const parts = merchant.split(/\s{2,}|\s+[-#]\s+/); // Split on multiple spaces or " - "
    if (parts.length > 0) {
      merchant = parts[0].trim();
    }

    return merchant;
  }

  private normalizeDate(dateStr: string): string {
    // Convert MM/DD/YYYY or MM-DD-YYYY to YYYY-MM-DD
    const parts = dateStr.split(/[\/\-]/);
    if (parts.length === 3) {
      const [month, day, year] = parts;
      const fullYear = year.length === 2 ? `20${year}` : year;
      return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return dateStr;
  }
}

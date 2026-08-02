import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import { readFileSync } from 'fs';

interface WordBox {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  page: number;
}

interface VisualLine {
  y: number;
  words: WordBox[];
  text: string;
}

interface ColumnAnchor {
  x1: number; // Right edge (for right-aligned numeric columns)
  label: 'date' | 'amount' | 'balance' | 'description';
}

interface ParsedTransaction {
  date: string;
  description: string;
  merchant?: string;
  transactionType?: string;
  amount: number;
  balance: number;
  bbox?: { x0: number; y0: number; x1: number; y1: number; page: number };
  rawText: string;
}

interface StatementResult {
  institutionName: string;
  accountNumber: string;
  accountType: string;
  statementPeriod: { startDate: string; endDate: string };
  beginningBalance?: number;
  endingBalance?: number;
  transactions: ParsedTransaction[];
  stats: {
    deterministic: number;
    needsReview: number;
    headerDetected: boolean;
  };
}

export class CoordinateBasedStatementParser {
  private readonly Y_TOLERANCE = 2.5; // Points tolerance for same line
  private readonly COLUMN_CLUSTER_TOLERANCE = 5.0; // Points tolerance for column alignment

  private readonly HEADER_TOKENS = new Set([
    'date', 'posted', 'transacted', 'merchant', 'location', 'description',
    'amount', 'balance', 'debit', 'credit', 'withdrawal', 'deposit',
    'transaction', 'check', 'reference', '年月日', '摘要', '残高', 'お引出し',
    'お預入れ', '取引日', '取引内容'
  ]);

  private readonly AMOUNT_PATTERN = /^[\-\+]?\$?\s*[\d,]+\.\d{2}[\-\+]?$/;
  private readonly DATE_PATTERNS = [
    /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/,
    /^\d{1,2}\s+\d{1,2}$/, // MM DD format
  ];

  async parse(filePath: string): Promise<StatementResult> {
    // Extract all words with coordinates
    const allWords = await this.extractWordsWithCoordinates(filePath);

    // Step 1: Cluster words into visual lines by Y coordinate
    const lines = this.clusterIntoLines(allWords);

    // Step 2: Detect header row
    const headerIndex = this.detectHeaderRow(lines);
    const headerDetected = headerIndex !== -1;

    // Step 3: Find numeric column anchors by clustering RIGHT edges (x1)
    const columnAnchors = this.detectColumnAnchors(allWords, headerIndex);

    // Step 4: Parse transaction lines
    const transactions: ParsedTransaction[] = [];
    let currentTransaction: Partial<ParsedTransaction> | null = null;

    for (let i = headerIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      
      // Assign words to columns
      const columnData = this.assignWordsToColumns(line.words, columnAnchors);

      // Check if this line has an amount (if yes, it's a transaction row)
      const hasAmount = columnData.amount !== null;

      if (hasAmount) {
        // Save previous transaction if exists
        if (currentTransaction) {
          transactions.push(this.finalizeTransaction(currentTransaction));
        }

        // Start new transaction
        currentTransaction = {
          date: columnData.date || '',
          description: columnData.description || '',
          amount: columnData.amount!,
          balance: columnData.balance || 0,
          rawText: line.text,
          bbox: {
            x0: Math.min(...line.words.map(w => w.x0)),
            y0: Math.min(...line.words.map(w => w.y0)),
            x1: Math.max(...line.words.map(w => w.x1)),
            y1: Math.max(...line.words.map(w => w.y1)),
            page: line.words[0]?.page || 1,
          },
        };
      } else {
        // Continuation line - append to description
        if (currentTransaction && line.text.trim()) {
          currentTransaction.description += ' ' + line.text.trim();
          currentTransaction.rawText += '\n' + line.text;
          
          // Extend bbox
          if (currentTransaction.bbox) {
            currentTransaction.bbox.y1 = Math.max(
              currentTransaction.bbox.y1,
              Math.max(...line.words.map(w => w.y1))
            );
          }
        }
      }
    }

    // Save last transaction
    if (currentTransaction) {
      transactions.push(this.finalizeTransaction(currentTransaction));
    }

    // Extract metadata
    const metadata = this.extractMetadata(lines.slice(0, Math.max(10, headerIndex)));

    return {
      institutionName: metadata.institution,
      accountNumber: metadata.accountNumber,
      accountType: metadata.accountType,
      statementPeriod: metadata.period,
      beginningBalance: metadata.beginningBalance,
      endingBalance: metadata.endingBalance,
      transactions,
      stats: {
        deterministic: transactions.filter(t => this.isDeterministic(t)).length,
        needsReview: transactions.filter(t => !this.isDeterministic(t)).length,
        headerDetected,
      },
    };
  }

  private async extractWordsWithCoordinates(filePath: string): Promise<WordBox[]> {
    const pdfBuffer = readFileSync(filePath);
    const pdfData = new Uint8Array(pdfBuffer);
    const loadingTask = pdfjsLib.getDocument({ data: pdfData });
    const pdfDocument = await loadingTask.promise;

    const allWords: WordBox[] = [];

    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      for (const item of textContent.items) {
        if ('str' in item && item.str.trim()) {
          const transform = item.transform;
          const x0 = transform[4];
          const y0 = transform[5];
          const width = item.width;
          const height = item.height;

          allWords.push({
            text: item.str,
            x0,
            y0,
            x1: x0 + width,
            y1: y0 + height,
            page: pageNum,
          });
        }
      }
    }

    return allWords;
  }

  private clusterIntoLines(words: WordBox[]): VisualLine[] {
    if (words.length === 0) return [];

    // Sort by page, then Y coordinate
    const sorted = [...words].sort((a, b) => {
      if (a.page !== b.page) return a.page - b.page;
      return a.y0 - b.y0;
    });

    const lines: VisualLine[] = [];
    let currentLine: WordBox[] = [sorted[0]];
    let currentY = sorted[0].y0;

    for (let i = 1; i < sorted.length; i++) {
      const word = sorted[i];
      
      // Check if same line (within tolerance and same page)
      if (
        word.page === currentLine[0].page &&
        Math.abs(word.y0 - currentY) <= this.Y_TOLERANCE
      ) {
        currentLine.push(word);
      } else {
        // Save current line
        const sortedLine = currentLine.sort((a, b) => a.x0 - b.x0);
        lines.push({
          y: currentY,
          words: sortedLine,
          text: sortedLine.map(w => w.text).join(' '),
        });

        // Start new line
        currentLine = [word];
        currentY = word.y0;
      }
    }

    // Save last line
    if (currentLine.length > 0) {
      const sortedLine = currentLine.sort((a, b) => a.x0 - b.x0);
      lines.push({
        y: currentY,
        words: sortedLine,
        text: sortedLine.map(w => w.text).join(' '),
      });
    }

    return lines;
  }

  private detectHeaderRow(lines: VisualLine[]): number {
    for (let i = 0; i < Math.min(lines.length, 30); i++) {
      const line = lines[i];
      const lowerText = line.text.toLowerCase();
      
      // Count how many header tokens are present
      let matchCount = 0;
      for (const token of this.HEADER_TOKENS) {
        if (lowerText.includes(token)) {
          matchCount++;
        }
      }

      // If 2+ header tokens, this is likely the header
      if (matchCount >= 2) {
        return i;
      }
    }

    return -1; // No header found
  }

  private detectColumnAnchors(words: WordBox[], headerIndex: number): ColumnAnchor[] {
    // Find all amount-shaped tokens (right-aligned numbers with 2 decimals)
    const amountCandidates = words.filter(w => this.AMOUNT_PATTERN.test(w.text));

    if (amountCandidates.length === 0) {
      return [];
    }

    // Cluster by RIGHT edge (x1) - this is the key insight
    const x1Values = amountCandidates.map(w => w.x1);
    const clusters = this.clusterValues(x1Values, this.COLUMN_CLUSTER_TOLERANCE);

    // Sort clusters by X position (left to right)
    const sortedClusters = clusters.sort((a, b) => a.center - b.center);

    // Assign labels: typically rightmost is balance, second-rightmost is amount
    const anchors: ColumnAnchor[] = [];

    if (sortedClusters.length >= 2) {
      anchors.push({
        x1: sortedClusters[sortedClusters.length - 1].center,
        label: 'balance',
      });
      anchors.push({
        x1: sortedClusters[sortedClusters.length - 2].center,
        label: 'amount',
      });
    } else if (sortedClusters.length === 1) {
      // Only one numeric column - assume it's the amount
      anchors.push({
        x1: sortedClusters[0].center,
        label: 'amount',
      });
    }

    return anchors;
  }

  private clusterValues(values: number[], tolerance: number): Array<{ center: number; values: number[] }> {
    if (values.length === 0) return [];

    const sorted = [...values].sort((a, b) => a - b);
    const clusters: Array<{ center: number; values: number[] }> = [];
    let currentCluster = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] - sorted[i - 1] <= tolerance) {
        currentCluster.push(sorted[i]);
      } else {
        // Save current cluster
        clusters.push({
          center: currentCluster.reduce((a, b) => a + b) / currentCluster.length,
          values: currentCluster,
        });
        currentCluster = [sorted[i]];
      }
    }

    // Save last cluster
    clusters.push({
      center: currentCluster.reduce((a, b) => a + b) / currentCluster.length,
      values: currentCluster,
    });

    return clusters;
  }

  private assignWordsToColumns(
    words: WordBox[],
    anchors: ColumnAnchor[]
  ): { date: string | null; description: string | null; amount: number | null; balance: number | null } {
    const result = {
      date: null as string | null,
      description: null as string | null,
      amount: null as number | null,
      balance: null as number | null,
    };

    const descriptionWords: WordBox[] = [];

    for (const word of words) {
      // Check if this word belongs to a numeric column
      let assignedToColumn = false;

      for (const anchor of anchors) {
        // Check if word's RIGHT edge is close to this anchor
        if (Math.abs(word.x1 - anchor.x1) <= this.COLUMN_CLUSTER_TOLERANCE) {
          // Parse the amount
          const value = this.parseAmount(word.text);
          
          if (value !== null) {
            if (anchor.label === 'amount') {
              result.amount = value;
            } else if (anchor.label === 'balance') {
              result.balance = value;
            }
          }

          assignedToColumn = true;
          break;
        }
      }

      // If not assigned to numeric column, check if it's a date
      if (!assignedToColumn) {
        if (this.isDate(word.text)) {
          result.date = word.text;
        } else {
          // Everything else is description
          descriptionWords.push(word);
        }
      }
    }

    // Build description from remaining words
    if (descriptionWords.length > 0) {
      result.description = descriptionWords
        .sort((a, b) => a.x0 - b.x0)
        .map(w => w.text)
        .join(' ');
    }

    return result;
  }

  private parseAmount(text: string): number | null {
    // Remove $, spaces, and check for trailing minus/plus
    let cleaned = text.replace(/[\$\s]/g, '');
    
    // Check for trailing minus (debit indicator)
    const isDebit = cleaned.endsWith('-') || cleaned.startsWith('-');
    cleaned = cleaned.replace(/[\-\+]/g, '');

    // Parse the number
    const value = parseFloat(cleaned.replace(/,/g, ''));
    
    if (isNaN(value)) return null;

    return isDebit ? -value : value;
  }

  private isDate(text: string): boolean {
    for (const pattern of this.DATE_PATTERNS) {
      if (pattern.test(text)) return true;
    }
    return false;
  }

  private finalizeTransaction(txn: Partial<ParsedTransaction>): ParsedTransaction {
    // Extract merchant from description
    const merchant = this.extractMerchant(txn.description || '');

    // Detect transaction type
    const transactionType = this.detectTransactionType(txn.description || '');

    return {
      date: this.normalizeDate(txn.date || ''),
      description: txn.description || '',
      merchant,
      transactionType,
      amount: txn.amount || 0,
      balance: txn.balance || 0,
      bbox: txn.bbox,
      rawText: txn.rawText || '',
    };
  }

  private extractMerchant(description: string): string {
    // Remove common prefixes
    let merchant = description
      .replace(/^(POS Debit|ATM|ACH|Deposit|Transfer|Fee|Debit Card)\s*[-:]?\s*/i, '')
      .replace(/\s+Card\s+\d+/i, '')
      .replace(/\s+Transaction\s+\d{2}[-\/]\d{2}[-\/]\d{2}/i, '')
      .replace(/\s+Chk\s+\d+/i, '')
      .trim();

    // Extract first significant part
    const parts = merchant.split(/\s{2,}/);
    return parts[0] || merchant;
  }

  private detectTransactionType(description: string): string {
    const lower = description.toLowerCase();
    
    if (/pos debit|debit card|purchase/.test(lower)) return 'POS_DEBIT';
    if (/atm|withdrawal|cash/.test(lower)) return 'ATM';
    if (/ach|direct deposit|electronic/.test(lower)) return 'ACH';
    if (/deposit|credit/.test(lower)) return 'DEPOSIT';
    if (/transfer|xfer/.test(lower)) return 'TRANSFER';
    if (/fee|charge|service/.test(lower)) return 'FEE';
    if (/check|chk/.test(lower)) return 'CHECK';
    
    return 'OTHER';
  }

  private normalizeDate(dateStr: string): string {
    // Handle MM DD format
    const mmDdMatch = dateStr.match(/^(\d{1,2})\s+(\d{1,2})$/);
    if (mmDdMatch) {
      const [, month, day] = mmDdMatch;
      const year = new Date().getFullYear();
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    // Handle MM/DD/YYYY or MM-DD-YYYY
    const slashMatch = dateStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (slashMatch) {
      const [, month, day, year] = slashMatch;
      const fullYear = year.length === 2 ? `20${year}` : year;
      return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return dateStr;
  }

  private isDeterministic(txn: ParsedTransaction): boolean {
    // Transaction is deterministic if it has all required fields
    return !!(
      txn.date &&
      txn.description &&
      txn.amount !== 0 &&
      txn.merchant
    );
  }

  private extractMetadata(headerLines: VisualLine[]): {
    institution: string;
    accountNumber: string;
    accountType: string;
    period: { startDate: string; endDate: string };
    beginningBalance?: number;
    endingBalance?: number;
  } {
    const text = headerLines.map(l => l.text).join('\n');

    // Extract institution
    const institutionPatterns = [
      /navy federal|nfcu/i,
      /chase|jpmorgan/i,
      /bank of america/i,
      /wells fargo/i,
      /citibank/i,
    ];

    let institution = 'Unknown';
    for (const pattern of institutionPatterns) {
      if (pattern.test(text)) {
        institution = text.match(pattern)?.[0] || 'Unknown';
        break;
      }
    }

    // Extract account number
    const accountMatch = text.match(/account\s+number\s*:?\s*(\d+)|(\d{4,})/i);
    const accountNumber = accountMatch ? (accountMatch[1] || accountMatch[2]) : 'Unknown';

    // Extract account type
    let accountType = 'unknown';
    if (/checking/i.test(text)) accountType = 'checking';
    if (/savings/i.test(text)) accountType = 'savings';
    if (/credit/i.test(text)) accountType = 'credit';

    // Extract period
    const periodMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*(?:to|through|-)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
    const period = periodMatch
      ? {
          startDate: this.normalizeDate(periodMatch[1]),
          endDate: this.normalizeDate(periodMatch[2]),
        }
      : {
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
        };

    return {
      institution,
      accountNumber,
      accountType,
      period,
    };
  }
}

import { BaseParser, FinancialDocument, ParserResult, ParserType, ParserUtils } from './base-parser';
import { readFile } from 'fs/promises';

/**
 * Native PDF Text Parser
 * 
 * Extracts text from digital PDFs using PDF.js (pdfjs-dist).
 * This should run BEFORE OCR because it's faster and more accurate
 * for PDFs created digitally (bank statements, bills, loan statements).
 * 
 * Falls back to OCR if little/no usable text is found.
 */
export class PDFParser extends BaseParser {
  readonly name = 'PDF Native Text Parser';
  readonly type: ParserType = 'native_pdf';

  private minTextThreshold = 100; // Minimum characters to consider usable

  supports(document: FinancialDocument): boolean {
    return document.mimeType === 'application/pdf';
  }

  async parse(document: FinancialDocument): Promise<ParserResult> {
    const startTime = Date.now();
    
    try {
      // Read PDF file
      const buffer = await readFile(document.filepath);
      
      // Extract text using PDF.js
      const textContent = await this.extractText(buffer);
      
      // Check if we have enough usable text
      if (textContent.fullText.length < this.minTextThreshold) {
        return {
          documentType: 'unknown',
          confidence: 0.1,
          fields: [],
          records: [],
          warnings: [
            this.createWarning(
              'LOW_TEXT_CONTENT',
              'Insufficient text extracted. Document may be scanned or image-based. Consider OCR.',
              'warning'
            ),
          ],
          metadata: {
            parserType: this.type,
            processingTime: Date.now() - startTime,
            pageCount: textContent.pageCount,
            textLength: textContent.fullText.length,
          },
        };
      }

      // Extract financial data from text
      const fields = await this.extractFields(textContent);
      const records = await this.extractRecords(textContent, fields);

      return {
        documentType: 'unknown', // Classification happens in separate parser
        confidence: 0.7,
        fields,
        records,
        warnings: [],
        metadata: {
          parserType: this.type,
          processingTime: Date.now() - startTime,
          pageCount: textContent.pageCount,
          textLength: textContent.fullText.length,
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
            'PARSE_ERROR',
            `Failed to parse PDF: ${error.message}`,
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

  private async extractText(buffer: Buffer): Promise<{
    fullText: string;
    pages: Array<{ pageNumber: number; text: string }>;
    pageCount: number;
  }> {
    // This is a placeholder - in production, use pdfjs-dist
    // For now, return mock structure
    const pages = [
      { pageNumber: 1, text: 'Mock PDF text content for testing' },
    ];
    
    return {
      fullText: pages.map(p => p.text).join('\n'),
      pages,
      pageCount: pages.length,
    };
  }

  private async extractFields(textContent: any) {
    const fields = [];
    const text = textContent.fullText;

    // Extract currency values
    const currencies = ParserUtils.extractCurrency(text);
    currencies.forEach((curr, idx) => {
      fields.push(
        this.createField(
          `amount_${idx}`,
          curr.value,
          'unknown',
          0.7,
          {
            page: 1,
            rawText: curr.raw,
            parserType: this.type,
          }
        )
      );
    });

    // Extract percentages (interest rates)
    const percentages = ParserUtils.extractPercentage(text);
    percentages.forEach((pct, idx) => {
      fields.push(
        this.createField(
          `rate_${idx}`,
          pct.value,
          'interest_rate',
          0.6,
          {
            page: 1,
            rawText: pct.raw,
            parserType: this.type,
          }
        )
      );
    });

    // Extract dates
    const dates = ParserUtils.extractDates(text);
    dates.forEach((date, idx) => {
      fields.push(
        this.createField(
          `date_${idx}`,
          date.value,
          'unknown',
          0.8,
          {
            page: 1,
            rawText: date.raw,
            parserType: this.type,
          }
        )
      );
    });

    // Extract account numbers
    const accountNumbers = ParserUtils.extractAccountNumbers(text);
    accountNumbers.forEach((accNum, idx) => {
      fields.push(
        this.createField(
          `account_${idx}`,
          accNum,
          'unknown',
          0.75,
          {
            page: 1,
            rawText: accNum,
            parserType: this.type,
          }
        )
      );
    });

    return fields;
  }

  private async extractRecords(textContent: any, fields: any[]) {
    // This is where we'd create normalized financial records
    // For now, return empty array - records are created by specialized parsers
    return [];
  }
}

/**
 * TODO: Implement actual PDF.js integration
 * 
 * Install: npm install pdfjs-dist
 * 
 * Implementation example:
 * 
 * import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
 * 
 * const loadingTask = pdfjsLib.getDocument(buffer);
 * const pdf = await loadingTask.promise;
 * 
 * for (let i = 1; i <= pdf.numPages; i++) {
 *   const page = await pdf.getPage(i);
 *   const textContent = await page.getTextContent();
 *   const text = textContent.items.map(item => item.str).join(' ');
 *   pages.push({ pageNumber: i, text });
 * }
 */

# 📄 LedgerLens Parser Architecture

Complete documentation for the document parsing system.

---

## 🏗️ Architecture Overview

```
┌─────────────┐
│   UPLOAD    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────┐
│  FILE TYPE DETECTION    │  (PDF, Image, CSV, etc.)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ DOCUMENT CLASSIFICATION │  (Loan, Bank Statement, Receipt, etc.)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│   PARSER PIPELINE       │
│  1. Native PDF Extract  │  ← Try first (fast, accurate)
│  2. OCR Fallback        │  ← If PDF has no text
│  3. Layout Detection    │  ← Find tables, forms
│  4. Specialized Parser  │  ← Loan, bank, receipt parsers
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ FINANCIAL CLASSIFICATION│  (Amount → Debt Balance, etc.)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ VALIDATION & DEDUPLICATION
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│    USER REVIEW          │  (Low-confidence items)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ NORMALIZED LEDGER RECORDS
└─────────────────────────┘
```

---

## 🎯 Parser Types

### 1. **Native PDF Parser** (`native_pdf`)
**Best for**: Digital PDFs (bank statements, loan statements, bills)

**Extracts**:
- Text content
- Font information
- Page positions
- Text coordinates
- Reading order

**Tools**: PDF.js, pdfjs-dist, unpdf, pdf-parse

**When to use**: Always run FIRST before OCR (faster & more accurate)

**Code**: `server/lib/parsers/pdf-parser.ts`

---

### 2. **OCR Parser** (`ocr`)
**Best for**: Scanned PDFs, photographed receipts, screenshots, handwritten docs

**Extracts**:
- Words
- Lines
- Paragraphs
- Confidence scores
- Bounding boxes

**Tools**: Tesseract.js, Tesseract OCR, PaddleOCR, EasyOCR

**When to use**: Fallback when native PDF extraction returns < 100 characters

**Code**: Not yet implemented (placeholder in pdf-parser.ts)

---

### 3. **Layout-Aware Parser** (`layout_aware`)
**Best for**: Complex formatted documents (credit reports, tax forms, multi-column layouts)

**Recognizes**:
- Headings
- Paragraphs
- Tables
- Form sections
- Headers/footers
- Columns
- Checkboxes
- Signatures

**Tools**: LayoutLM, Donut, AWS Textract, Google Document AI

**Output example**:
```json
{
  "type": "table",
  "page": 2,
  "boundingBox": {
    "x": 0.12,
    "y": 0.31,
    "width": 0.72,
    "height": 0.26
  }
}
```

---

### 4. **Table Parser** (`table`)
**Best for**: Transaction lists, payment histories, loan schedules, account summaries

**Identifies**:
- Rows
- Columns
- Header names
- Merged cells
- Numeric values
- Repeated structures

**Example output**:
```json
[
  {
    "date": "2026-07-13",
    "description": "ACH PAYMENT",
    "debit": 684.25,
    "credit": null,
    "balance": 41259.08
  }
]
```

**Tools**: Camelot, Tabula, pdfplumber

---

### 5. **Key-Value Form Parser** (`key_value`)
**Best for**: Labeled field documents (loan statements, pay stubs, utility bills)

**Pairs**:
```
Loan Number: 430015999590
Interest Rate: 7.190%
Remaining Balance: $41,259.08
Due Date: August 1, 2026
```

**Output**:
```json
{
  "loanNumber": "430015999590",
  "interestRate": 7.19,
  "remainingBalance": 41259.08,
  "dueDate": "2026-08-01"
}
```

---

### 6. **Template Parser** (`template`)
**Best for**: Known document formats from specific institutions

**Rules**:
```typescript
if (issuer === 'NFCU' && type === 'Loan Statement') {
  balance = extractNear('Remaining Balance')
  apr = extractNear('Interest Rate')
  account = extractNear('Loan Number')
}
```

**Pros**: Highly accurate, predictable  
**Cons**: Breaks when layout changes, requires one template per issuer

**Code**: `server/lib/parsers/loan-statement-parser.ts`

---

### 7. **Regex/Rule Parser** (`regex`)
**Best for**: Finding recognizable patterns

**Patterns**:
```javascript
// Currency
/\$[\d,]+\.\d{2}/

// Percentage (interest rates)
/\d{1,2}\.\d{1,3}\s?%/

// Account numbers
/(?:Account|Loan)\s*(?:Number|No\.?)[:\s]+([A-Z0-9-]+)/

// Dates
/\d{1,2}[/-]\d{1,2}[/-]\d{4}/
```

**Use case**: Identify candidates, not make final decisions

---

### 8. **NLP/Semantic Parser** (`nlp`)
**Best for**: Understanding context around values

**Example**:
```
"Remaining Balance $41,259.08" → type: debt_balance
"Payment Received $684.25" → type: debt_payment
```

**Identifies**:
- Organizations
- Dates
- Monetary amounts
- Account types
- Financial terms
- Label-value relationships

---

### 9. **LLM Structured Output Parser** (`llm`)
**Best for**: Messy, unstructured, or unknown document formats

**Input**:
```
NFCU Loan Statement
Remaining Balance: $41,259.08
Interest Rate: 7.190%
Monthly Payment: $684.25
```

**Schema**:
```typescript
type LoanStatement = {
  institution: string;
  balance: number | null;
  interestRate: number | null;
  monthlyPayment: number | null;
};
```

**Output**:
```json
{
  "institution": "NFCU",
  "balance": 41259.08,
  "interestRate": 7.19,
  "monthlyPayment": 684.25
}
```

**Important**: Every extracted value must retain:
- Page number
- Source text
- Bounding box
- Confidence
- Parser used
- Review status

---

### 10. **Financial Classification Parser** (`classification`)
**Best for**: Business logic specific to LedgerLens

**Converts**:
```
Detected: "$41,259.08"
Context: "Remaining Balance"
↓
Normalized:
{
  type: "debt_balance",
  amount: 41259.08,
  account: "NFCU loan",
  frequency: "one-time snapshot"
}
```

**Categories**:
```typescript
type FinancialRecordType =
  | "income"
  | "expense"
  | "debt_balance"
  | "account_balance"
  | "payment"
  | "interest_rate"
  | "credit_limit"
  | "minimum_payment"
  | "fee"
  | "tax"
  | "asset_value"
  | "unknown";
```

---

### 11. **Transaction Parser** (`transaction`)
**Best for**: Repeated financial entries (bank statements, credit cards)

**Extracts**:
- Posting date
- Transaction date
- Description
- Merchant
- Debit/Credit
- Balance
- Category

**Normalization**:
```
Original: "WAL-MART #1234 GEORGETOWN TX"
↓
Normalized merchant: "Walmart"
Category: "Groceries"
```

**Detects**:
- Recurring payments
- Transfers
- Refunds
- Duplicates
- Payroll deposits
- Debt payments

**Code**: `server/lib/parsers/descriptor-parser.js`

---

### 12. **CSV/Spreadsheet Parser** (`csv`)
**Best for**: Bank exports, accounting software exports

**Formats**:
- CSV
- XLSX
- TSV
- OFX
- QFX
- QIF

**Tools**: Papa Parse, SheetJS

**Column mapping**:
```
Uploaded column       LedgerLens field
──────────────────────────────────────
Posted Date           transactionDate
Details               description
Debit                 expenseAmount
Credit                incomeAmount
Balance               runningBalance
```

---

### 13. **Receipt/Invoice Parser** (`receipt`)
**Best for**: Vendor receipts, invoices

**Extracts**:
- Vendor
- Invoice number
- Purchase date
- Subtotal
- Tax
- Tip
- Total
- Line items
- Payment method

**Output**:
```json
{
  "merchant": "Office Depot",
  "date": "2026-07-12",
  "subtotal": 84.99,
  "tax": 7.01,
  "total": 92.00,
  "items": [
    {
      "description": "Printer paper",
      "amount": 24.99
    }
  ]
}
```

---

### 14. **Credit Report Parser** (`credit_report`)
**Best for**: Credit bureau reports (Equifax, Experian, TransUnion)

**Extracts**:
- Bureau
- Creditor
- Account type
- Account status
- Balance
- Credit limit
- Monthly payment
- Past-due amount
- Open date
- Last reported date
- Payment history
- Remarks
- Inquiries
- Collections
- Public records

**Unit**: Account record (not individual amounts)

---

### 15. **Document Classifier** (`classification`)
**Best for**: Determining document type BEFORE extraction

**Classes**:
- `bank_statement`
- `credit_card_statement`
- `loan_statement`
- `pay_stub`
- `credit_report`
- `tax_form`
- `invoice`
- `receipt`
- `utility_bill`
- `insurance_document`
- `investment_statement`
- `unknown`

**Methods**:
- Filename analysis
- First-page text keywords
- Page layout patterns
- Institution logo detection
- ML classification (future)

**Code**: `server/lib/parsers/document-classifier.ts`

---

## 🔄 Parser Pipeline

### Recommended Flow

```typescript
const parsers = [
  new DocumentClassifier(),      // 1. What type?
  new LoanStatementParser(),     // 2. Specialized
  new BankStatementParser(),     // 3. Specialized
  new PayStubParser(),           // 4. Specialized
  new PDFParser(),               // 5. Generic fallback
  new GenericFinancialParser(),  // 6. Last resort
];
```

### Processing Order

1. **Upload** → Store file, create document record
2. **Classification** → Determine document type
3. **Native Extraction** → Try PDF.js text extraction
4. **OCR Fallback** → If text < 100 chars
5. **Specialized Parser** → Route to loan/bank/receipt parser
6. **Field Extraction** → Find amounts, dates, rates
7. **Financial Classification** → Label each field
8. **Validation** → Check for duplicates, conflicts
9. **User Review** → Flag low-confidence items
10. **Ledger Post** → Create normalized records

---

## 📊 Data Flow

### Input: FinancialDocument
```typescript
{
  id: "doc_123",
  filename: "2026-07-13_STMSSBM.pdf",
  filepath: "/uploads/user_abc/...",
  mimeType: "application/pdf",
  size: 245678,
  uploadedAt: "2026-08-01T12:00:00Z",
  uploadedBy: "user_abc"
}
```

### Output: ParserResult
```typescript
{
  documentType: "loan_statement",
  confidence: 0.92,
  
  fields: [
    {
      name: "loan_number",
      value: "430015999590-92",
      type: "unknown",
      confidence: 0.95,
      source: {
        page: 1,
        rawText: "Loan Number 430015999590-92",
        parserType: "template"
      },
      needsReview: false
    },
    {
      name: "remaining_balance",
      value: 41259.08,
      type: "debt_balance",
      confidence: 0.96,
      source: {
        page: 1,
        rawText: "Remaining Balance $41,259.08",
        parserType: "template"
      },
      needsReview: false
    },
    {
      name: "interest_rate",
      value: 7.19,
      type: "interest_rate",
      confidence: 0.77,
      candidates: [
        { value: 7.19, confidence: 0.85, rawText: "Interest Rate 7.190 %" },
        { value: 7.19, confidence: 0.40, rawText: "Rate 7.190 % Remaining" }
      ],
      needsReview: true
    }
  ],
  
  records: [
    {
      id: "rec_xyz",
      type: "debt_balance",
      amount: 41259.08,
      description: "Remaining Loan Balance",
      account: "NFCU Loan 430015999590-92",
      confidence: 0.96,
      needsReview: false,
      sourceFields: ["loan_number", "remaining_balance"]
    }
  ],
  
  warnings: [
    {
      code: "MULTIPLE_RATE_MATCHES",
      message: "Found 2 matches for interest rate with different confidence",
      severity: "warning",
      field: "interest_rate"
    }
  ],
  
  metadata: {
    parserType: "template",
    processingTime: 234,
    institution: "Navy Federal Credit Union",
    accountNumber: "430015999590-92",
    statementDate: "2026-07-13"
  }
}
```

---

## 🗄️ Database Schema

### Core Tables

**documents**
- Document metadata and classification
- Status tracking (uploaded → processing → parsed → reviewed)
- Institution, account, statement date

**document_fields**
- Individual extracted fields
- Confidence scores
- Candidates (for ambiguous fields)
- User corrections

**document_financial_records**
- Normalized records ready for ledger
- Type, amount, date, merchant, category
- Link to source fields
- Ledger posting status

**document_warnings**
- Parser errors and warnings
- Severity levels
- Field-specific issues

**merchant_dictionary**
- User-specific merchant normalization cache
- Transaction descriptor → canonical name
- Category mappings
- Usage statistics

See `migrations/003_add_document_metadata.sql` for full schema.

---

## 💡 Best Practices

### 1. Always Preserve Provenance
Every extracted value must track:
- Source text
- Page number
- Bounding box
- Parser used
- Confidence score

### 2. Never Overwrite Raw Data
- Store `raw_descriptor` separately from `merchant_name`
- Keep original PDF file
- Allow re-parsing from scratch

### 3. User Corrections Override Everything
```typescript
resolvedBy: "user" → confidence: 1.0
Never re-resolve user-corrected fields
```

### 4. Dictionary > LLM
- Check dictionary first (free, instant)
- LLM only for cache misses
- Write LLM results back to dictionary

### 5. Batch LLM Calls
```
42 transactions with 6 unknown merchants
= ONE LLM call about 6 strings
≠ 42 separate LLM calls
```

### 6. Review Thresholds
```typescript
confidence >= 0.90  → Auto-accept
confidence 0.70-0.89 → Flag for review
confidence < 0.70   → Require review
```

### 7. Validation Rules
- Subtotal + Tax should ≈ Total
- Debit + Credit should ≈ Balance change
- Dates should be reasonable (not in future)
- Amounts should match expected patterns

---

## 🧪 Testing

### Test Cases

1. **Digital PDF** → Native extraction works
2. **Scanned PDF** → Falls back to OCR
3. **NFCU Loan Statement** → Extracts all fields
4. **Unknown Institution** → Generic parser works
5. **Ambiguous Values** → Creates candidates
6. **Low Confidence** → Flags for review
7. **User Correction** → Updates dictionary
8. **Duplicate Merchant** → Aggregates correctly

### Mock Data

Use `test-fixtures/` with:
- Sample PDFs from each institution
- Edge cases (handwritten, poor scans)
- Multi-page documents
- Non-English documents
- Corrupted files

---

## 📦 Dependencies

```json
{
  "pdfjs-dist": "^3.x",           // PDF text extraction
  "tesseract.js": "^5.x",         // OCR (future)
  "pdf-parse": "^1.x",            // Alternative PDF parser
  "papaparse": "^5.x",            // CSV parsing
  "prettier": "^3.x"              // Code formatting
}
```

---

## 🚀 Future Enhancements

1. **OCR Integration** - Tesseract.js for scanned docs
2. **Table Detection** - Camelot/Tabula integration
3. **Receipt Parser** - Specialized OCR + line item extraction
4. **Credit Report Parser** - Multi-account extraction
5. **ML Classification** - Fine-tuned document classifier
6. **Vision-LLM** - GPT-4o/Claude for complex layouts
7. **Batch Processing** - Queue system for async parsing
8. **Webhook Notifications** - Alert when parsing complete
9. **Confidence Calibration** - ML model for confidence scores
10. **Auto-correction** - Learn from user edits

---

## 📚 References

- [PDF.js Documentation](https://mozilla.github.io/pdf.js/)
- [Tesseract.js](https://tesseract.projectnaptha.com/)
- [Plaid Transactions API](https://plaid.com/docs/api/products/transactions/)
- [LedgerLens Parser Code](server/lib/parsers/)

---

**Created**: August 1, 2026  
**Last Updated**: August 1, 2026  
**Status**: ✅ Core parsers implemented, OCR/ML pending

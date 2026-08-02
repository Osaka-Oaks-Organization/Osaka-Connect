# Tax Document Processing Pipeline - Complete Architecture

Self-hosted, privacy-first tax document processing with IRS form parsing, merchant verification, and evidence reconciliation.

---

## Architecture Overview

```
Upload → Quarantine → Malware Scan → Processing Queue
                                           ↓
                         [Job Worker Pool: 10 stages]
                                           ↓
                    Native PDF → OCR → Layout → Form Detection
                                           ↓
                    Box/Line Mapping → Field Extraction
                                           ↓
                    Schema Validation → Evidence Matching
                                           ↓
                    Reconciliation → User Review → Audit Trail
```

---

## Stack Selection

### Frontend
- **React/Next.js** - App framework
- **react-dropzone** - File upload with validation
- **PDF.js / react-pdf** - PDF rendering and text layer
- **Zustand** - State management
- **TanStack Query** - Server state
- **React Hook Form** - Form handling
- **Zod** - Type validation
- **MapLibre GL JS** - Location display

### Backend Parsing
- **Python FastAPI** - Parser API service
- **Docling** - Layout-aware document parsing
- **PaddleOCR** - OCR with table detection
- **PyMuPDF** - Fast native PDF text extraction
- **pdfplumber** - Coordinate-aware extraction
- **OpenCV** - Image preprocessing
- **ClamAV** - Malware scanning

### Data Storage
- **PostgreSQL + PostGIS** - Relational data + spatial
- **MinIO** - S3-compatible object storage
- **Redis** - Job queue (BullMQ/Celery)
- **Meilisearch** - Redacted document search

### Validation
- **IRS MeF XML Schemas** - Official field definitions
- **JSON Schema / Ajv** - Inter-service validation
- **Custom reconciliation rules** - Business logic

### Merchant Verification
- **Photon** - Self-hosted OSM geocoder (fuzzy text)
- **Overture Maps** - 60M POI database (offline)
- **Geolonia** - Japanese address normalization
- **国税庁 法人番号** - Japan corporate registry
- **RapidFuzz** - Fuzzy name matching
- **PostgreSQL pg_trgm** - Trigram similarity

---

## Document Processing Stages

### Stage 1: Upload & Security
```typescript
interface IncomingTaxFile {
  file: File;
  evidenceType?: TaxEvidenceType;
  taxpayerId: string;
  taxYearId: string;
  expectedFormType?: string; // W-2, 1099-NEC, etc.
  
  // Security
  mimeType: string;
  fileSignature: string; // Magic bytes
  virusScanStatus: 'pending' | 'clean' | 'infected';
  
  // Origin tracking
  uploadMethod: 'drag_drop' | 'camera' | 'email_import';
  deviceLocation?: GPSCoordinates;
}
```

**Flow**:
1. react-dropzone validates MIME + size
2. Upload to quarantine bucket
3. ClamAV malware scan
4. Move to processing bucket
5. Enqueue parser job

### Stage 2: Native PDF Extraction
```python
# PyMuPDF for digital PDFs
import fitz

doc = fitz.open(pdf_path)
for page in doc:
    words = page.get_text("words")  # (x0, y0, x1, y1, text, block, line, word)
    
# pdfplumber for coordinate-aware tables
import pdfplumber

with pdfplumber.open(pdf_path) as pdf:
    page = pdf.pages[0]
    tables = page.extract_tables()
    words = page.extract_words()
```

**Coverage**: ~90% of digital tax documents

### Stage 3: OCR Fallback
```python
# PaddleOCR for scanned documents
from paddleocr import PaddleOCR

ocr = PaddleOCR(use_angle_cls=True, lang='en', use_gpu=True)
result = ocr.ocr(img_path, cls=True)

# Returns: text, confidence, bounding_box, layout_type
```

**When triggered**:
- Native extraction confidence < 80%
- No text layer detected
- User flags "scan quality poor"

### Stage 4: Layout Detection
```python
# Docling for structure extraction
from docling.document_converter import DocumentConverter

converter = DocumentConverter()
result = converter.convert(pdf_path)

# Produces:
# - Document hierarchy (headings, sections)
# - Tables with cell structure
# - Reading order
# - Provenance (source locations)
```

**Outputs**:
- Headings, paragraphs, tables
- Multi-column detection
- Reading order
- Table cells exported to CSV

### Stage 5: Form Detection
```typescript
interface TaxFormDefinition {
  formNumber: string; // W-2, 1099-NEC, 1040, Schedule C
  taxYear: number;
  revision?: string; // Rev. 2026
  
  aliases: string[];
  identifyingText: string[]; // "Wage and Tax Statement"
  
  fields: TaxFieldDefinition[];
  expectedPages: number;
  
  // IRS MeF mapping
  mefSchema: string; // Path to XSD
  mefElementMap: Record<string, string>; // field -> XML element
}
```

**Detection logic**:
1. Search for form identifiers ("Form W-2", "OMB No. 1545-0008")
2. Match against registry (40+ common forms)
3. Extract tax year from "For calendar year 2026"
4. Load field definitions for that form/year

### Stage 6: Box/Line Mapping
```typescript
interface TaxFieldDefinition {
  fieldName: string; // wagesTipsOtherCompensation
  boxNumber?: string; // Box 1
  lineNumber?: string; // Line 1a
  scheduleName?: string; // Schedule C
  
  labels: string[]; // ["Wages, tips", "other compensation"]
  valueType: 'money' | 'date' | 'text' | 'boolean' | 'ein' | 'ssn';
  
  // Expected location (normalized 0-1)
  expectedRegion?: NormalizedBoundingBox;
  
  // Validation rules
  required?: boolean;
  minValue?: number;
  maxValue?: number;
  pattern?: string; // Regex for EIN, SSN, ZIP
  
  // IRS MeF element
  mefElement?: string; // WagesAmt
}
```

**Extraction strategy**:
1. Find label text ("Wages, tips, other compensation")
2. Locate value in expected region (right of label, or below)
3. Extract with context window
4. Validate against valueType
5. Store with source location

### Stage 7: Schema Validation
```typescript
// Zod runtime validation
import { z } from 'zod';

const w2Schema = z.object({
  formType: z.literal('W-2'),
  taxYear: z.number().int().min(2020).max(2030),
  
  // Box 1: Wages
  wagesTipsOtherCompensation: z.number().nonnegative(),
  
  // Box 2: Federal tax withheld
  federalIncomeTaxWithheld: z.number().nonnegative(),
  
  // Boxes 3-6: Social Security / Medicare
  socialSecurityWages: z.number().nonnegative(),
  socialSecurityTaxWithheld: z.number().nonnegative(),
  medicareWagesAndTips: z.number().nonnegative(),
  medicareTaxWithheld: z.number().nonnegative(),
  
  // Box 12: Codes
  box12Codes: z.array(z.object({
    code: z.string().length(1), // A-Z, AA-EE
    amount: z.number()
  })),
  
  // Employer info
  employerEIN: z.string().regex(/^\d{2}-\d{7}$/),
  employerName: z.string().min(1),
  employerAddress: addressSchema,
  
  // Employee info
  employeeSSN: z.string().regex(/^\d{3}-\d{2}-\d{4}$/),
  employeeName: z.string().min(1),
  employeeAddress: addressSchema,
  
  sourceLocations: z.record(z.string(), sourceLocationSchema)
});

// Validate against IRS MeF business rules
const businessRules = [
  {
    rule: 'W2_BOX1_MINIMUM',
    check: (w2) => w2.socialSecurityWages <= w2.wagesTipsOtherCompensation,
    message: 'Box 3 (SS wages) cannot exceed Box 1 (total wages)'
  },
  {
    rule: 'W2_FEDERAL_TAX_REASONABLE',
    check: (w2) => w2.federalIncomeTaxWithheld <= w2.wagesTipsOtherCompensation * 0.37,
    message: 'Federal tax withheld exceeds maximum possible rate'
  }
];
```

### Stage 8: Evidence Matching
```typescript
interface EvidenceLinkCandidate {
  evidenceId: string; // W-2 document ID
  targetType: 'income' | 'expense' | 'payment' | 'refund';
  targetId: string; // Bank transaction ID
  
  matchScore: number; // 0-1
  signals: {
    amountMatch: number; // Exact or close match
    dateMatch: number; // Within 5 days
    employerMatch: number; // Name similarity
    accountMatch: number; // Deposited to expected account
    referenceMatch: number; // "ACH PAYROLL" in descriptor
  };
  
  status: 'suggested' | 'confirmed' | 'rejected' | 'needs_review';
  
  autoConfidenceThreshold: number; // Auto-confirm if score > 0.95
}
```

**Matching strategies**:
- **W-2 → Payroll deposits**: Match employer EIN, amount, date range
- **1099-INT → Interest transactions**: Match bank + amount
- **Receipt → Expense transaction**: Match merchant + amount + date
- **Tax payment → Bank transfer**: Match amount + IRS reference

### Stage 9: Reconciliation Rules
```typescript
class TaxReconciliationRule {
  code: string;
  severity: 'error' | 'warning' | 'info';
  
  appliesTo(context: TaxYearContext): boolean;
  evaluate(context: TaxYearContext): TaxValidationIssue[];
}

// Example: W-2 total matches 1040 wages
class W2WageReconciliation implements TaxReconciliationRule {
  code = 'W2_1040_WAGE_MISMATCH';
  severity = 'warning';
  
  appliesTo(ctx: TaxYearContext): boolean {
    return ctx.w2Records.length > 0 && ctx.form1040 !== undefined;
  }
  
  evaluate(ctx: TaxYearContext): TaxValidationIssue[] {
    const w2Total = ctx.w2Records
      .reduce((sum, w2) => sum.plus(w2.wagesTipsOtherCompensation), new Decimal(0));
    
    const form1040Wages = new Decimal(ctx.form1040.wages ?? 0);
    const difference = w2Total.minus(form1040Wages).abs();
    
    if (difference.lte(1)) return []; // Rounding tolerance
    
    return [{
      id: crypto.randomUUID(),
      code: this.code,
      severity: this.severity,
      message: `W-2 total ($${w2Total}) differs from Form 1040 wages ($${form1040Wages})`,
      affectedDocuments: [
        ...ctx.w2Records.map(w2 => w2.documentId),
        ctx.form1040.documentId
      ],
      suggestedAction: difference.gt(100) ? 'review_required' : 'verify_rounding'
    }];
  }
}
```

**Built-in rules**:
- W-2 wages = 1040 Line 1
- 1099 totals = Schedule 1 / Schedule B / Schedule D
- Estimated tax payments = 1040 Line 26
- Withholding across all forms = 1040 Line 25
- Schedule C revenue - expenses = net profit
- Assets = Liabilities + Equity (for business)

### Stage 10: User Review & Audit
```typescript
interface TaxFieldAuditEvent {
  id: string;
  entityType: 'w2' | '1099' | '1040' | 'schedule_c' | 'receipt';
  entityId: string;
  fieldName: string;
  
  // Value chain
  rawValue?: unknown; // OCR output
  parserValue?: unknown; // After normalization
  normalizedValue?: unknown; // After type coercion
  userConfirmedValue?: unknown; // User override
  
  action: 'extracted' | 'normalized' | 'confirmed' | 'edited' | 'ignored' | 'flagged';
  
  actorType: 'parser' | 'system' | 'user' | 'tax_professional';
  actorId?: string;
  reason?: string;
  
  confidence: number;
  sourceLocation?: SourceLocation;
  
  createdAt: string;
}
```

**Audit principles**:
- Never update original parser events (append-only)
- Track every value change with reason
- Store source location for every field
- Enable full reconstruction of extraction history

---

## Merchant Location Verification

### Self-Hosted Stack

```bash
# 1. Download Overture Maps (Texas + Japan regions)
pip install overturemaps
overturemaps download \
  --bbox=-98.2,29.9,-97.2,30.8 \
  -f geoparquet \
  --type=place \
  -o texas_poi.parquet

# 2. Load into PostgreSQL + PostGIS
psql -d ledgerlens << SQL
CREATE EXTENSION postgis;
CREATE EXTENSION pg_trgm;

CREATE TABLE merchant_gazetteer (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  location GEOGRAPHY(POINT, 4326),
  
  street TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  
  phone TEXT,
  website TEXT,
  
  source TEXT, -- 'overture', 'osm', 'user_confirmed'
  confidence REAL,
  
  -- Search indexes
  name_trgm GIN (name gin_trgm_ops),
  location_gist GIST (location)
);
SQL

# 3. Set up Photon for fuzzy geocoding
wget https://download.geofabrik.de/north-america/us/texas-latest.osm.pbf
java -jar photon.jar -nominatim-import -country-code us,jp

# 4. Japanese address normalization
pip install normalize-japanese-addresses
curl -sL https://github.com/geolonia/japanese-addresses/archive/refs/heads/master.tar.gz | tar xzf -
```

### Merchant Resolution Pipeline

```typescript
interface MerchantResolutionRequest {
  rawDescriptor: string; // "WMT SUPERCENTER 01303 GEORETOWN TX"
  amount?: number;
  transactionDate?: string;
  
  // Optional hints
  lastKnownCity?: string;
  cardLast4?: string;
  deviceLocation?: GPSCoordinates;
}

interface MerchantResolutionResult {
  status: 'verified' | 'probable' | 'multiple_candidates' | 'not_found' | 'online_only';
  
  selectedCandidate?: MerchantCandidate;
  candidates: MerchantCandidate[];
  
  verificationSignals: {
    storeNumberMatch: boolean;
    brandMatch: number; // 0-1 similarity
    locationProximity?: number; // meters from device GPS
    addressMatch: number;
    postalCodeMatch: boolean;
    userHistoryMatch: boolean; // Previously confirmed this location
  };
  
  confidence: number;
}

interface MerchantCandidate {
  id: string;
  name: string;
  brand?: string;
  category: string;
  
  address: {
    street?: string;
    city: string;
    state?: string;
    postalCode?: string;
    country: string;
  };
  
  location: {
    latitude: number;
    longitude: number;
  };
  
  storeNumber?: string;
  phone?: string;
  website?: string;
  
  matchScore: number;
  matchReasons: string[];
}
```

**Resolution stages**:
1. **Extract clues** from descriptor (store number, brand, location)
2. **Normalize** with libpostal or Geolonia (for JP)
3. **Query local gazetteer** (pg_trgm fuzzy match)
4. **Fallback to Photon** if local miss
5. **Score candidates** with multiple signals
6. **GPS proximity boost** if device location available
7. **Return top 3** for user confirmation

### Colored Label System

```typescript
interface TransactionLabel {
  id: string;
  name: string;
  color: string; // Hex color
  icon?: string; // Lucide icon name
  
  type: 'category' | 'tag' | 'tax_deduction' | 'flag';
  
  // Tax categorization
  taxCategory?: string; // IRS Schedule C line
  deductible: boolean;
  requiresReceipt: boolean;
  
  // Auto-apply rules
  autoApplyRules?: LabelRule[];
  
  // User preferences
  isSystemLabel: boolean; // Built-in vs user-created
  userId?: string;
}

interface LabelRule {
  merchantPattern?: string; // Regex or fuzzy match
  amountRange?: { min?: number; max?: number };
  categories?: string[];
  
  action: 'suggest' | 'auto_apply';
  confidence: number;
}
```

**Built-in labels**:
- 🟢 **Business Expense** (deductible)
- 🔵 **Office Supplies** (Schedule C Line 18)
- 🟡 **Meals & Entertainment** (50% deductible)
- 🟠 **Travel** (Schedule C Line 24a)
- 🔴 **Personal** (not deductible)
- 🟣 **Needs Receipt** (flagged for evidence)
- ⚪ **Review Required** (uncertain categorization)

**Autofill dropdown**:
```typescript
<Combobox>
  <ComboboxInput
    placeholder="Add label..."
    onChange={(e) => {
      const query = e.target.value;
      const suggestions = fuzzySearchLabels(query, {
        includeSystemLabels: true,
        includeUserLabels: true,
        sortBy: 'frequency' // Most used first
      });
      setSuggestions(suggestions);
    }}
  />
  <ComboboxOptions>
    {suggestions.map(label => (
      <ComboboxOption
        key={label.id}
        value={label}
        style={{ borderLeft: `4px solid ${label.color}` }}
      >
        <span className={`icon-${label.icon}`} />
        {label.name}
        {label.taxCategory && (
          <span className="text-xs text-muted">
            {label.taxCategory}
          </span>
        )}
      </ComboboxOption>
    ))}
  </ComboboxOptions>
</Combobox>
```

---

## Database Schema Extensions

```sql
-- Tax documents
CREATE TABLE tax_documents (
  id UUID PRIMARY KEY,
  person_id UUID REFERENCES people(id),
  tax_year_id UUID REFERENCES tax_years(id),
  
  document_type TEXT NOT NULL, -- w2, 1099_nec, 1040, schedule_c, receipt
  form_number TEXT,
  form_revision TEXT,
  
  file_path TEXT NOT NULL,
  file_size BIGINT,
  page_count INT,
  
  processing_status TEXT DEFAULT 'uploaded', -- uploaded, processing, parsed, reviewed, archived
  extraction_method TEXT, -- native_pdf, ocr, manual
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ
);

-- Tax extracted fields
CREATE TABLE tax_extracted_fields (
  id UUID PRIMARY KEY,
  document_id UUID REFERENCES tax_documents(id),
  
  field_name TEXT NOT NULL,
  field_label TEXT,
  box_number TEXT,
  line_number TEXT,
  schedule_name TEXT,
  
  raw_value TEXT, -- OCR output
  parser_value TEXT, -- Normalized
  user_value TEXT, -- User override
  final_value TEXT, -- Effective value
  
  value_type TEXT, -- money, date, text, boolean, ein, ssn
  
  confidence REAL,
  requires_review BOOLEAN DEFAULT FALSE,
  
  source_location JSONB, -- { page, boundingBox, rawText }
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tax validation issues
CREATE TABLE tax_validation_issues (
  id UUID PRIMARY KEY,
  tax_year_id UUID REFERENCES tax_years(id),
  
  issue_type TEXT NOT NULL, -- w2_total_mismatch, missing_1099, etc.
  severity TEXT NOT NULL, -- error, warning, info
  
  message TEXT NOT NULL,
  explanation TEXT,
  suggested_action TEXT,
  
  affected_document_ids UUID[],
  affected_field_ids UUID[],
  
  status TEXT DEFAULT 'open', -- open, acknowledged, resolved, ignored
  resolution_note TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Evidence links
CREATE TABLE evidence_links (
  id UUID PRIMARY KEY,
  
  evidence_document_id UUID REFERENCES tax_documents(id),
  target_type TEXT, -- income, expense, payment, asset
  target_id UUID,
  
  link_type TEXT, -- w2_payroll, receipt_expense, payment_confirmation
  match_score REAL,
  match_signals JSONB,
  
  status TEXT DEFAULT 'suggested', -- suggested, confirmed, rejected
  confirmed_by UUID REFERENCES people(id),
  confirmed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Merchant gazetteer
CREATE TABLE merchant_gazetteer (
  id UUID PRIMARY KEY,
  
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  
  location GEOGRAPHY(POINT, 4326),
  street TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  
  store_number TEXT,
  phone TEXT,
  website TEXT,
  
  source TEXT, -- overture, osm, user_confirmed, 国税庁
  corporate_number TEXT, -- Japanese 法人番号
  confidence REAL,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX merchant_name_trgm ON merchant_gazetteer USING GIN (name gin_trgm_ops);
CREATE INDEX merchant_location_gist ON merchant_gazetteer USING GIST (location);

-- Transaction labels
CREATE TABLE transaction_labels (
  id UUID PRIMARY KEY,
  person_id UUID REFERENCES people(id),
  
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT,
  
  type TEXT DEFAULT 'category', -- category, tag, tax_deduction, flag
  tax_category TEXT, -- IRS Schedule C line
  deductible BOOLEAN DEFAULT FALSE,
  requires_receipt BOOLEAN DEFAULT FALSE,
  
  auto_apply_rules JSONB,
  
  is_system_label BOOLEAN DEFAULT FALSE,
  usage_count INT DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transaction label assignments
CREATE TABLE transaction_label_assignments (
  transaction_id UUID REFERENCES transactions(id),
  label_id UUID REFERENCES transaction_labels(id),
  
  applied_by TEXT, -- system, user, rule
  confidence REAL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  PRIMARY KEY (transaction_id, label_id)
);

-- Audit events
CREATE TABLE tax_field_audit_events (
  id UUID PRIMARY KEY,
  
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  
  raw_value TEXT,
  parser_value TEXT,
  normalized_value TEXT,
  user_confirmed_value TEXT,
  
  action TEXT NOT NULL, -- extracted, normalized, confirmed, edited, ignored, flagged
  
  actor_type TEXT NOT NULL, -- parser, system, user, tax_professional
  actor_id UUID,
  reason TEXT,
  
  confidence REAL,
  source_location JSONB,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX audit_entity_idx ON tax_field_audit_events(entity_type, entity_id, field_name);
CREATE INDEX audit_created_idx ON tax_field_audit_events(created_at DESC);
```

---

## Next Steps

1. **Install dependencies** (see requirements files)
2. **Set up Podman services** (Postgres + PostGIS, Redis, MinIO, ClamAV)
3. **Download Overture Maps** for Texas + Japan
4. **Set up Photon** with regional extracts
5. **Create form registry** (W-2, 1099s, 1040)
6. **Build parser job workers** (10 stages)
7. **Wire up frontend** (upload, review, reconciliation)
8. **Test with sample documents**

**Priority order**:
1. W-2 parser (most common, well-structured)
2. 1099-NEC parser
3. Receipt OCR + merchant resolution
4. Tax payment evidence linking
5. Form 1040 summary validation
6. Schedule C business expenses

---

## Security & Privacy

- All processing happens on your infrastructure
- No cloud OCR by default (PaddleOCR runs locally)
- Malware scanning before processing
- SSN/EIN redaction in search indexes
- Audit trail for every field access
- Role-based access (taxpayer, preparer, admin)
- Document retention policies
- GDPR/CCPA data deletion workflows

---

## Performance Targets

- Upload → quarantine: <1s
- Malware scan: <5s per document
- Native PDF extraction: <200ms per page
- OCR fallback: <2s per page
- Form detection: <500ms
- Field extraction: <1s per form
- Reconciliation: <3s per tax year
- Full W-2 processing: <10s end-to-end

---

## References

- [IRS MeF Schemas](https://www.irs.gov/e-file-providers/modernized-e-file-mef-schemas-and-business-rules)
- [Overture Maps](https://overturemaps.org/)
- [Docling](https://github.com/DS4SD/docling)
- [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR)
- [Photon](https://github.com/komoot/photon)
- [Geolonia Japanese Addresses](https://github.com/geolonia/normalize-japanese-addresses)
- [libpostal](https://github.com/openvenues/libpostal)

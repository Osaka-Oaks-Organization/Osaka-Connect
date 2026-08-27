# 📄 Document Management Interface

Comprehensive document library with upload, extraction tracking, viewing, naming, and labeling.

---

## 🚀 Access

**URL:** http://localhost:3001/workspace/documents/manage

**Login with demo credentials:**
- `demo@ledgerlens.local` / `demo123`
- `admin@ledgerlens.local` / `admin123`

---

## ✨ Features

### 1. Document Upload
- **Drag & Drop:** Drop PDF files directly into the upload zone
- **Browse:** Click "browse" to select files from your computer
- **Multiple Files:** Upload multiple statements at once
- **Automatic Processing:** Files are sent to statement-engine API for extraction

### 2. Document Library View
Grid view of all your documents showing:
- **Status:** Real-time extraction progress (uploaded → processing → completed)
- **Metadata:** Upload date, file size, page count
- **Stats:** Transaction count, extraction tier used
- **Labels:** Custom tags for organization
- **Quick Actions:** View, label, rename, delete

### 3. Document Naming
- **Click the edit icon** next to any document name
- **Type new name** and press Enter or click away
- **Changes saved instantly** to the backend
- **Use descriptive names** like "Chase Checking Jan 2024"

### 4. Document Viewing
- **Click "View"** on any document card
- **See extracted transactions** in a clean table
- **Edit name** directly in viewer
- **Download original PDF** for reference
- **Manage labels** inline

### 5. Document Labeling
- **Add custom tags** like "tax-2024", "needs-review", "personal", "business"
- **Filter by labels** (coming soon)
- **Quick identification** of document types
- **Remove labels** by clicking the × icon

---

## 📊 Status Indicators

| Status | Icon | Meaning |
|--------|------|---------|
| **Uploaded** | 🕐 Clock | File received, queued for processing |
| **Processing** | ⏳ Spinner | OCR cascade running (can take 30-60s) |
| **Completed** | ✅ Check | Extraction finished, transactions available |
| **Needs Review** | ⚠️ Warning | Reconciliation failed, manual review required |
| **Error** | ❌ Alert | Processing failed, error message shown |

---

## 🔄 Workflow Example

### Upload a Bank Statement

```bash
1. Navigate to /workspace/documents/manage
2. Drag PDF file into upload zone
3. Status changes: uploaded → processing
4. Wait 30-60 seconds (watch status icon)
5. Status changes: completed ✅
6. See transaction count appear (e.g., "47 transactions")
```

### Organize Your Documents

```bash
1. Click edit icon next to "statement.pdf"
2. Rename to "Chase Checking - January 2024"
3. Click "Label" button
4. Add tags: "2024", "chase", "checking"
5. Add another: "tax-deductible"
6. Documents now organized and searchable
```

### Review Extracted Data

```bash
1. Click "View" on any completed document
2. See all extracted transactions in table
3. Check dates, descriptions, amounts
4. Verify page numbers for audit trail
5. Download original PDF if needed
6. Close viewer to return to library
```

---

## 🔗 API Integration

The document manager connects to the statement-engine API:

### Upload Endpoint
```bash
POST http://localhost:8000/documents
Content-Type: multipart/form-data

Body:
  file: <binary PDF data>
  person_id: <user ID from session>

Response:
{
  "id": "doc-123abc",
  "name": "statement.pdf",
  "status": "uploaded",
  "uploaded_at": "2024-01-20T10:30:00Z"
}
```

### List Documents
```bash
GET http://localhost:8000/documents?person_id=demo-user-1

Response:
{
  "documents": [
    {
      "id": "doc-123abc",
      "name": "Chase Checking Jan 2024",
      "status": "completed",
      "page_count": 6,
      "transaction_count": 47,
      "extraction_tier": 1,
      "labels": ["2024", "chase", "checking"],
      "uploaded_at": "2024-01-20T10:30:00Z"
    }
  ]
}
```

### Update Document
```bash
PATCH http://localhost:8000/documents/doc-123abc
Content-Type: application/json

Body:
{
  "name": "New Name",
  "labels": ["label1", "label2"]
}
```

### Get Transactions
```bash
GET http://localhost:8000/transactions?doc_id=doc-123abc

Response:
{
  "transactions": [
    {
      "date": "2024-01-15",
      "description": "WALMART PURCHASE",
      "amount_cents": -4567,
      "category": "shopping",
      "page_num": 2,
      "bbox": [100, 200, 300, 220]
    }
  ]
}
```

### Delete Document
```bash
DELETE http://localhost:8000/documents/doc-123abc

Response: 204 No Content
```

---

## 🎯 Use Cases

### Tax Preparation
```bash
1. Upload all bank statements for the year
2. Label with "tax-2024"
3. Label business expenses with "business"
4. Label personal with "personal"
5. Filter by label (when ready)
6. Export transactions for accountant
```

### Budget Analysis
```bash
1. Upload last 3 months of statements
2. Label by account: "checking", "savings", "credit-card"
3. View extracted transactions
4. Analyze spending patterns
5. Identify recurring charges
```

### Dispute Preparation (FCRA)
```bash
1. Upload statement with disputed charge
2. Rename: "Dispute - Fraudulent Charge - Experian"
3. Label: "dispute", "fraud", "in-progress"
4. View document to get transaction details
5. Generate dispute letter (coming soon)
6. Track status with labels
```

### Loan Application
```bash
1. Upload last 6 months of statements
2. Rename with clear dates
3. Label: "loan-app-2024"
4. Verify all transactions extracted correctly
5. Download PDFs for lender
```

---

## 🛠️ Backend Requirements

### API Endpoints Needed

The document manager expects these endpoints to exist in the statement-engine API:

**Required (core functionality):**
- `POST /documents` - Upload file
- `GET /documents` - List user's documents
- `GET /documents/{id}` - Get document details
- `PATCH /documents/{id}` - Update name/labels
- `DELETE /documents/{id}` - Delete document
- `GET /documents/{id}/download` - Download original PDF
- `GET /transactions` - Get transactions for doc_id

**Optional (enhanced features):**
- `GET /documents/{id}/status` - Real-time status polling
- `POST /documents/{id}/retry` - Retry failed extraction
- `GET /documents/{id}/preview` - Generate thumbnail

### Database Schema

```sql
-- Documents table
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL,
  name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  status TEXT NOT NULL, -- uploaded, processing, completed, needs_review, error
  extraction_tier INTEGER,
  page_count INTEGER,
  transaction_count INTEGER,
  labels TEXT[], -- Array of label strings
  file_path TEXT NOT NULL,
  file_size INTEGER,
  uploaded_at TIMESTAMP NOT NULL DEFAULT NOW(),
  processing_started_at TIMESTAMP,
  completed_at TIMESTAMP,
  error_message TEXT,
  CONSTRAINT valid_status CHECK (status IN ('uploaded', 'processing', 'completed', 'needs_review', 'error'))
);

CREATE INDEX idx_documents_person ON documents(person_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_labels ON documents USING GIN(labels);

-- Transactions table (already exists)
-- Just needs doc_id reference
ALTER TABLE transactions ADD COLUMN doc_id TEXT REFERENCES documents(id);
CREATE INDEX idx_transactions_doc ON transactions(doc_id);
```

---

## 🧪 Testing Checklist

### Basic Upload
- [ ] Drag PDF into upload zone
- [ ] Click "browse" and select PDF
- [ ] Upload multiple files at once
- [ ] See status change to "processing"
- [ ] Wait for "completed" status
- [ ] Verify transaction count appears

### Document Management
- [ ] Click edit icon to rename document
- [ ] Type new name and press Enter
- [ ] See name update immediately
- [ ] Click "Label" to add tag
- [ ] See label appear on card
- [ ] Click × on label to remove
- [ ] Verify label removed

### Document Viewing
- [ ] Click "View" on document
- [ ] See document details at top
- [ ] Verify transaction table loads
- [ ] Check dates, descriptions, amounts
- [ ] Edit name in viewer
- [ ] Add/remove labels in viewer
- [ ] Click "Download PDF"
- [ ] Click "Close" to return to library

### Error Handling
- [ ] Upload non-PDF file (should reject)
- [ ] Upload corrupted PDF (should show error)
- [ ] Try to delete document (confirm dialog)
- [ ] Verify document removed after delete
- [ ] Handle API errors gracefully

### Real-time Updates
- [ ] Upload document
- [ ] Watch status auto-refresh every 5 seconds
- [ ] Status changes without page reload
- [ ] Transaction count updates automatically

---

## 🎨 Customization

### Change Polling Interval

Edit `document-manager.tsx`:

```typescript
// Current: 5 second refresh
useEffect(() => {
  fetchDocuments();
  const interval = setInterval(fetchDocuments, 5000); // Change this
  return () => clearInterval(interval);
}, [fetchDocuments]);
```

### Add More Metadata Fields

Update the `Document` type:

```typescript
type Document = {
  // ... existing fields
  institution?: string;
  account_number?: string;
  statement_period?: string;
  beginning_balance?: number;
  ending_balance?: number;
};
```

### Custom Label Presets

Add quick-add label buttons:

```tsx
<div className="label-presets">
  <button onClick={() => addLabel(doc.id, '2024')}>2024</button>
  <button onClick={() => addLabel(doc.id, 'tax')}>Tax</button>
  <button onClick={() => addLabel(doc.id, 'business')}>Business</button>
</div>
```

---

## 📚 Related Documentation

- **Testing Guide:** `TESTING_GUIDE.md` - Full app testing checklist
- **Stack Architecture:** `STACK_ARCHITECTURE.md` - How OCR pipeline works
- **API Docs:** http://localhost:8000/docs - Swagger endpoints

---

## 🚀 Next Steps

**Try it now:**
```bash
# 1. Make sure services are running
docker compose --profile engine ps

# 2. Open the document manager
open http://localhost:3001/workspace/documents/manage

# 3. Login with demo credentials
Email: demo@ledgerlens.local
Password: demo123

# 4. Upload a bank statement PDF
# 5. Watch it process automatically
# 6. View extracted transactions
```

**Coming Soon:**
- Filter by label
- Search by name/description
- Bulk operations (delete multiple, add label to many)
- Document preview/thumbnails
- Export transactions to CSV/Excel
- Merge documents from same statement
- Split multi-account statements

---

**Status:** ✅ Ready to use with statement-engine API  
**Page:** `/workspace/documents/manage`  
**Component:** `document-manager.tsx`

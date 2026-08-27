# 📄 Document Manager - Quick Reference

---

## 🚀 Access

```
URL: http://localhost:3001/workspace/documents/manage
Login: demo@ledgerlens.local / demo123
```

---

## ⚡ Quick Actions

### Upload
```
1. Drag PDF → Drop in upload zone
2. OR click "browse" → Select file
3. Wait 30-60 seconds for processing
4. Status: 🕐 → ⏳ → ✅
```

### Rename
```
1. Click ✏️ icon next to document name
2. Type new name
3. Press Enter (or click away)
```

### Label
```
1. Click "Label" button on document card
2. Enter tag name (e.g., "tax-2024")
3. Add multiple labels
4. Remove with × icon
```

### View
```
1. Click "View" button
2. See all extracted transactions
3. Download original PDF
4. Edit name/labels inline
5. Click "Close" to return
```

### Delete
```
1. Click 🗑️ trash icon
2. Confirm deletion
3. Document removed permanently
```

---

## 📊 Status Icons

| Icon | Status |
|------|--------|
| 🕐 | Uploaded (queued) |
| ⏳ | Processing (OCR running) |
| ✅ | Completed (ready to view) |
| ⚠️ | Needs Review (manual check) |
| ❌ | Error (see message) |

---

## 🎯 Use Cases

**Tax Prep**
```
Upload all 2024 statements
→ Label with "tax-2024"
→ Label business with "business"
→ Export for accountant
```

**Budget Analysis**
```
Upload last 3 months
→ Label by account type
→ View transactions
→ Analyze spending
```

**Dispute (FCRA)**
```
Upload statement with disputed charge
→ Rename: "Dispute - [Issue]"
→ Label: "dispute", "in-progress"
→ Generate letter
```

---

## 📱 Screenshot Guide

### Library View
```
┌────────────────────────────────────────────┐
│  [📤 Drop PDF files here or browse]        │
└────────────────────────────────────────────┘

┌───────────┐ ┌───────────┐ ┌───────────┐
│ 📄 ✅     │ │ 📄 ⏳     │ │ 📄 ✅     │
│ Chase Jan │ │ BofA Feb  │ │ Wells Mar │
│ 47 txns   │ │ 0 txns    │ │ 52 txns   │
│ 2024      │ │           │ │ 2024 tax  │
│ View Label│ │ View Label│ │ View Label│
└───────────┘ └───────────┘ └───────────┘
```

### Document Viewer
```
┌────────────────────────────────────────────┐
│ Chase Checking - Jan 2024  ✏️              │
│ Status: completed | 6 pages | 47 txns     │
│ Labels: [2024] [chase] [+ Add Label]      │
├────────────────────────────────────────────┤
│ Date       Description      Amount  Page   │
│ 01/15/2024 WALMART         -$45.67  2      │
│ 01/16/2024 PAYROLL      +$2,500.00  3      │
│ 01/17/2024 RENT         -$1,200.00  3      │
└────────────────────────────────────────────┘
[Download PDF] [Close]
```

---

## 🔧 Troubleshooting

**Upload not working?**
```bash
# Check API is running
curl http://localhost:8000/health

# Check environment variable
docker compose exec ledgerlens env | grep STATEMENT_ENGINE_URL
```

**Documents not showing?**
```bash
# Verify login
# User ID must match person_id in database

# Check API response
curl http://localhost:8000/documents?person_id=demo-user-1
```

**Status stuck on "Processing"?**
```bash
# Check worker logs
docker compose logs engine-worker -f

# Look for errors or job completion
```

**Rename not saving?**
```bash
# Check PATCH endpoint exists
curl -X PATCH http://localhost:8000/documents/doc-123 \
  -H "Content-Type: application/json" \
  -d '{"name": "New Name"}'
```

---

## 🎨 Customization

### Change Refresh Rate
`document-manager.tsx` line ~50:
```typescript
const interval = setInterval(fetchDocuments, 5000); // 5s → change
```

### Add Label Presets
Add quick buttons for common labels:
```typescript
<button onClick={() => addLabel(doc.id, '2024')}>2024</button>
<button onClick={() => addLabel(doc.id, 'tax')}>Tax</button>
```

### Change API URL
Set environment variable:
```bash
NEXT_PUBLIC_STATEMENT_ENGINE_URL=http://your-api:8000
```

---

## 📚 Full Documentation

- **Complete Guide:** `DOCUMENT_MANAGEMENT.md`
- **Build Summary:** `DOCUMENT_MANAGER_SUMMARY.md`
- **Testing:** `TESTING_GUIDE.md`

---

## ✅ Feature Checklist

Core Features:
- ✅ Drag & drop upload
- ✅ Multi-file upload
- ✅ Real-time status tracking
- ✅ Inline document renaming
- ✅ Custom label system
- ✅ Transaction viewer
- ✅ PDF download
- ✅ Document deletion
- ✅ Auto-refresh (5s interval)
- ✅ Session integration

Coming Soon:
- ⏳ Filter by label
- ⏳ Search documents
- ⏳ Bulk operations
- ⏳ Document preview/thumbnails
- ⏳ Export to CSV
- ⏳ Merge/split documents

---

**Ready to test!** 🚀

```bash
open http://localhost:3001/workspace/documents/manage
```

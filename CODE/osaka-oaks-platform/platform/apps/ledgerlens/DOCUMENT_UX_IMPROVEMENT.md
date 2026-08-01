# 📄 Document Review UX Improvement

## Problem Statement

After OCR, stakeholders see a **wall of text** and buttons without clear structure:

❌ **Current Issues**:
- Can't identify which company/debtor the document is for
- Transactions are listed as raw text with context
- No clear way to edit individual items
- Can't see what's already added vs pending
- Noise mixed with real transactions
- No visual hierarchy

## Solution: Structured Review Panel

✅ **New Interface**:
- **Document Header Card** - Company, account, balance at-a-glance
- **Grouped Transaction Cards** - Organized by type (Debt, Income, Expense)
- **Inline Editing** - Click ✏️ to edit description and type
- **Visual Indicators** - Color coding, confidence badges, source tags
- **One-Click Actions** - Add to ledger or dismiss

## How It Works

### 1. Document Header (Purple Gradient Card)

```
📄 2026-07-13_STMSSSCM (3).pdf                     ✏️
─────────────────────────────────────────────────────
Company:         Chase Bank
Account:         ****1234
Statement Date:  July 13, 2026
Total Balance:   $2,026.16
```

**Editable Fields**: Click ✏️ to update company name, account number, or statement date.

### 2. Transaction Groups (Color-Coded Sections)

#### 💳 Debt & Balances (3)
Red accent - Outstanding balances, credit limits, amounts owed

#### 💰 Income (2)  
Green accent - Deposits, payments received, credits

#### 💸 Expenses (5)
Orange accent - Purchases, charges, debits

#### ❓ Needs Review (1)
Gray accent - Unclear classification, needs manual review

### 3. Transaction Cards

Each transaction appears as a card:

```
┌─────────────────────────────────────┐
│ $1,837.38                    ✏️  ✖  │
├─────────────────────────────────────┤
│ Outstanding Principal Balance        │
│ "...balance of Credit-SS: 14-24..."│
│ 📄 2026-07-13_STMSSSCM (3).pdf     │
│                                     │
│ [➕ Add to Ledger]                 │
│                                     │
│ 89% confidence                      │
└─────────────────────────────────────┘
```

**Click ✏️ to edit**:
- Change description
- Reclassify type (Income/Expense/Debt)
- Then save or cancel

**Click ✖ to dismiss** irrelevant items.

## Integration

### Step 1: Import Component

```tsx
import { DocumentReviewPanel } from '@/components/DocumentReviewPanel';
import '@/styles/document-review.css';
```

### Step 2: Prepare Data

```typescript
// Extract metadata from OCR
const metadata = {
  filename: files[0].name,
  company: extractCompanyName(text), // e.g., "Chase Bank"
  accountNumber: extractAccountNumber(text), // e.g., "****1234"
  statementDate: extractStatementDate(text),
  totalBalance: amounts.find(a => a.label?.includes('balance'))?.amount,
};

// Map amounts with original indexes for tracking
const reviewAmounts = amounts.map((hit, index) => ({
  ...hit,
  originalIndex: index,
}));
```

### Step 3: Render Panel

```tsx
<DocumentReviewPanel
  metadata={metadata}
  amounts={reviewAmounts}
  onAdd={(index, updates) => {
    // Update the amount with any edits
    const item = { ...amounts[index], ...updates };
    
    // Add to ledger
    addLine({
      label: item.label,
      amount: item.amount,
      flow: item.suggestedFlow,
      tags: ['document', item.sourceDoc, item.suggestedFlow],
    });
    
    // Mark as added
    setAdded(new Set(added).add(index));
    log('add', `Added ${item.label}: ${formatUsd(item.amount)}`);
  }}
  onDismiss={(index) => {
    setDismissed(new Set(dismissed).add(index));
    log('dismiss', `Dismissed index ${index}`);
  }}
  onUpdateMetadata={(updates) => {
    setMetadata({ ...metadata, ...updates });
  }}
/>
```

### Step 4: Helper Functions

```typescript
// Extract company from common patterns
function extractCompanyName(text: string): string | undefined {
  const patterns = [
    /(?:MARK\s+["'](.+?)["']\s+TO\s+CHANGE)/i,
    /(?:ADDRESS\s*:\s*(.+?)\n)/i,
    /^([A-Z][A-Za-z\s&]{3,30})\n/m,
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  
  return undefined;
}

// Extract account number (last 4 digits)
function extractAccountNumber(text: string): string | undefined {
  const match = text.match(/(?:Account|Acct).*?(\d{4})/i);
  return match ? `****${match[1]}` : undefined;
}

// Extract statement date
function extractStatementDate(text: string): string | undefined {
  const match = text.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : undefined;
}
```

## Visual Improvements

### Before
```
Extracted text ═════════════════════════════
MARK "X" TO CHANGE
ADDRESS/ORDER
... [500 lines of text] ...

Amount aggregator ($xx.yy) ═════════════════
1.20 hits · sum $37,206.10
- $837.38 suggested debt (89%) · ...
- $2,026.16 suggested debt (90%) · ...
[Add all suggested flows]
```

### After
```
┌─────────────────────────────────────────────┐
│ 📄 Credit Card Statement        Edit ✏️     │
│                                             │
│ Company:         Chase Bank                 │
│ Account:         ****1234                   │
│ Statement Date:  July 13, 2026              │
│ Total Balance:   $2,026.16                  │
└─────────────────────────────────────────────┘

💳 Debt & Balances (3)
─────────────────────────────────────────────
┌─────────────────────────────────────────┐
│ $837.38                          ✏️  ✖  │
│ Outstanding Principal Balance            │
│ 📄 page 1                                │
│ [➕ Add to Ledger]                       │
└─────────────────────────────────────────┘

💸 Expenses (5)
─────────────────────────────────────────────
[Individual transaction cards...]
```

## Benefits for Stakeholders

1. **Immediate Context**
   - See company name at top
   - Know which account this is
   - Understand document type

2. **Visual Organization**
   - Transactions grouped by type
   - Color-coded categories
   - Clear visual hierarchy

3. **Easy Navigation**
   - Scroll through organized cards
   - Edit inline without losing place
   - Search and filter still work

4. **Confidence Indicators**
   - See OCR confidence per item
   - Visual badges (high/medium/low)
   - Source page reference

5. **Clear Actions**
   - Edit button obvious
   - Add/Dismiss on each card
   - No confusion about state

## Responsive Design

- **Desktop**: Cards in single column, optimal reading
- **Tablet**: Same layout, slightly narrower
- **Mobile**: Stack vertically, touch-friendly buttons

## Accessibility

- **Keyboard Navigation**: Tab through cards, Enter to add
- **Screen Readers**: Semantic HTML, proper labels
- **Color Blind Safe**: Icons + text, not color alone
- **High Contrast**: Works in dark mode

## Testing Checklist

- [ ] Upload multi-page PDF with diverse amounts
- [ ] Verify metadata extraction (company, account)
- [ ] Check grouping (debt/income/expense separation)
- [ ] Test inline editing (change description, reclassify)
- [ ] Confirm add/dismiss tracking
- [ ] Try search and filter with new UI
- [ ] Test on mobile device

## Next Steps

1. **Auto-Extraction**: Use regex patterns to detect company names
2. **Statement Parsing**: Extract metadata from common formats
3. **Smart Grouping**: ML to improve flow classification
4. **Bulk Actions**: "Add all debt items" button
5. **History**: Show what was added in previous sessions

## Migration Path

**Phase 1** (Current): Keep existing table view as default  
**Phase 2**: Add toggle to switch to card view  
**Phase 3**: Make card view default, table as "Advanced"  
**Phase 4**: Remove old table view

This allows gradual rollout and user feedback before full commitment.

## File Locations

```
src/
├── components/
│   └── DocumentReviewPanel.tsx    # Main component
├── styles/
│   └── document-review.css        # Visual styles
└── app/workspace/documents/
    └── page.tsx                   # Integration point
```

## Example Screenshots

### Document Header
- Purple gradient card
- Company name editable
- Key balances highlighted

### Transaction Groups
- Color-coded sections
- Collapsible groups
- Count badges

### Individual Cards
- Amount prominent
- Context snippet
- One-click actions
- Confidence badge

---

**Status**: ✅ Component ready for integration  
**Effort**: ~2 hours to integrate into existing page  
**Impact**: Significantly improved stakeholder UX

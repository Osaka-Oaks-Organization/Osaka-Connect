# Credit Dispute Engine - Quick Start

## ✅ What's Included

Your LedgerLens platform now has:

### Core Engine (TypeScript)
- ✅ **Legal Authority Store** - Pinned USC/CFR text with content hashing
- ✅ **Rule Evaluator** - 5 FCRA rules (obsolescence, re-aging, cross-bureau, utilization)
- ✅ **Letter Generator** - With banned phrase blocking and fact gating
- ✅ **API Routes** - `/api/credit/analyze` and `/api/credit/dispute-letter`
- ✅ **React Component** - Full dispute workflow UI
- ✅ **Test Suite** - Vitest tests for rules and gates

### Safety Features
- 🛡️ **Fact Gating** - User must assert facts before letter generation
- 🛡️ **Banned Phrases** - Blocks legal conclusions ("violated", "must delete")
- 🛡️ **Citation Requirements** - Every finding cites specific statutes

---

## 🚀 Quick Test (5 minutes)

### 1. Start Dev Server
```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens
pnpm dev
```

### 2. Test Analysis API

**Terminal:**
```bash
curl -X POST http://localhost:3000/api/credit/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "tradelines": [{
      "id": "test_1",
      "creditor": "Portfolio Recovery",
      "account_mask": "1234",
      "is_derogatory": true,
      "dofd": "2017-01-01",
      "last_activity": "2016-12-01",
      "balance": 2500
    }],
    "asserted": {
      "test_1": {
        "dofd_correct": true,
        "account_is_mine": true
      }
    }
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "findings": [
    {
      "rule_code": "FCRA_OBSOLETE_COLLECTION",
      "headline": "The reporting period ... ended on 2024-07-04",
      "letter_eligible": true,
      "severity": "actionable"
    },
    {
      "rule_code": "FCRA_POSSIBLE_REAGING",
      "headline": "The reported date of first delinquency ... is 31 days LATER",
      "letter_eligible": true
    }
  ],
  "summary": {
    "actionable": 2,
    "letter_eligible": 2
  }
}
```

### 3. Test Letter Generation

```bash
curl -X POST http://localhost:3000/api/credit/dispute-letter \
  -H "Content-Type: application/json" \
  -d '{
    "consumer_name": "John Doe",
    "consumer_address": "123 Main St",
    "consumer_city_state_zip": "Austin, TX 78701",
    "bureau": "experian",
    "attestation": true,
    "items": [{
      "creditor": "Portfolio Recovery",
      "account_mask": "1234",
      "field_disputed": "Date of first delinquency",
      "reported_value": "2017-01-01",
      "user_stated_value": "2016-11-15",
      "factual_basis": "I have reviewed my bank statements and the account became delinquent on November 15, 2016, not January 1, 2017.",
      "citations": ["15 U.S.C. § 1681c(a)(4)", "15 U.S.C. § 1681c(c)(1)"],
      "evidence": ["Bank statements October-December 2016"]
    }]
  }'
```

**Expected**: Full formatted letter text

### 4. Test Banned Phrase Blocking

```bash
curl -X POST http://localhost:3000/api/credit/dispute-letter \
  -H "Content-Type: application/json" \
  -d '{
    "consumer_name": "John Doe",
    "consumer_address": "123 Main St",
    "consumer_city_state_zip": "Austin, TX 78701",
    "bureau": "experian",
    "attestation": true,
    "items": [{
      "creditor": "Test",
      "account_mask": "1234",
      "field_disputed": "balance",
      "reported_value": "1000",
      "factual_basis": "They violated federal law and must delete this",
      "citations": ["15 U.S.C. § 1681i"],
      "evidence": []
    }]
  }'
```

**Expected**: HTTP 400 with error about banned phrases

### 5. Run Test Suite
```bash
pnpm test server/lib/legal/__tests__
```

---

## 🔌 Integration Points

### With PDF Parser
Your coordinate-based statement parser already extracts transactions. Now add credit report parsing:

```typescript
// In your PDF parser
if (documentType === 'credit_report') {
  const tradelines = extractCreditTradelines(pdfText);
  
  // Analyze immediately
  const analysis = await fetch('/api/credit/analyze', {
    method: 'POST',
    body: JSON.stringify({ tradelines, asserted: {} })
  });
}
```

### With Plaid Integration
Cross-reference Plaid accounts with credit report tradelines:

```typescript
// After Plaid link success
const plaidAccounts = await getPlaidAccounts(accessToken);
const creditReport = await getCreditReport();

const tradelines = creditReport.accounts.map(account => ({
  id: account.id,
  bureau_values: {
    experian: { balance: account.balance },
    plaid: { balance: plaidAccounts.find(p => p.mask === account.mask)?.balance }
  }
}));

// Detect cross-source discrepancies
analyzeCredit(tradelines);
```

### With Transaction Review
Add dispute button to transaction table:

```tsx
<button onClick={() => disputeTransaction(transaction)}>
  Dispute This Transaction
</button>
```

---

## 📊 UI Integration

### Option 1: New Page

Create `/src/app/workspace/disputes/page.tsx`:

```tsx
import { CreditDisputeWorkflow } from '@/components/CreditDisputeWorkflow';

export default function DisputesPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Credit Disputes</h1>
      <CreditDisputeWorkflow tradelines={[]} />
    </div>
  );
}
```

### Option 2: Add to Documents Page

```tsx
// In src/app/workspace/documents/page.tsx
import { CreditDisputeWorkflow } from '@/components/CreditDisputeWorkflow';

// Add tab or section
<Tabs>
  <TabsContent value="upload">
    <StatementUploader />
  </TabsContent>
  <TabsContent value="disputes">
    <CreditDisputeWorkflow tradelines={creditTradelines} />
  </TabsContent>
</Tabs>
```

---

## 📖 Key Files

| File | Purpose |
|------|---------|
| `server/lib/legal/authority-corpus.json` | Pinned USC/CFR text (Layer 1) |
| `server/lib/legal/rules.ts` | Evaluation logic (Layer 2) |
| `server/lib/legal/explanations.ts` | Plain language (Layer 3) |
| `server/lib/legal/legal-engine.ts` | Main evaluator |
| `server/lib/legal/letter-generator.ts` | Letter generator with gates |
| `src/app/api/credit/analyze/route.ts` | Analysis API endpoint |
| `src/app/api/credit/dispute-letter/route.ts` | Letter generation endpoint |
| `src/components/CreditDisputeWorkflow.tsx` | React UI component |
| `CREDIT_DISPUTE_ENGINE_GUIDE.md` | Full documentation |

---

## 🎯 Next Steps

1. **Add PDF Export**
   ```bash
   pnpm add jspdf
   ```
   Then wrap letter text in PDF generation

2. **Connect to Your PDF Parser**
   Extract credit report tradelines from uploaded PDFs

3. **Add Evidence Upload**
   Let users attach supporting documents

4. **Build Assertion UI**
   Checkboxes and date pickers for required facts

5. **Add Tracking**
   Store dispute letters in database with status

---

## ⚠️ Before Production

### Legal Review
- Have product counsel review all generated letters
- Verify compliance with state credit services org laws
- Review banned phrase list

### User Education
- Add tooltips explaining each finding
- Show example evidence for each dispute type
- Warn about frivolous dispute consequences

### Data Security
- Encrypt credit report data at rest
- Log all letter generations with user attestations
- Implement retention policies

---

## 🆘 Troubleshooting

### "Cannot find module '@/server/lib/legal/...'"

Your `tsconfig.json` needs the alias:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/server/*": ["./server/*"]
    }
  }
}
```

### "Authority not found: usc-..."

The JSON file isn't loading. Check:
```typescript
import authorityCorpusData from './authority-corpus.json';
```

Add to `tsconfig.json`:
```json
{
  "compilerOptions": {
    "resolveJsonModule": true
  }
}
```

### API Route Not Found

Make sure Next.js is detecting the route:
```bash
ls -la src/app/api/credit/analyze/
# Should show: route.ts
```

---

## ✅ Success Criteria

You know it's working when:

1. **Analysis works**: `/api/credit/analyze` returns findings
2. **Gates work**: Letter blocked with banned phrases
3. **Letter generates**: Valid letter with citations
4. **Tests pass**: `pnpm test` shows green
5. **UI renders**: CreditDisputeWorkflow displays findings

---

## 📞 Support

- **Full Guide**: See `CREDIT_DISPUTE_ENGINE_GUIDE.md`
- **Tests**: Run `pnpm test server/lib/legal`
- **Legal Resources**: FCRA at https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title15-section1681

---

**You're ready to build compliant credit dispute features! 🚀**

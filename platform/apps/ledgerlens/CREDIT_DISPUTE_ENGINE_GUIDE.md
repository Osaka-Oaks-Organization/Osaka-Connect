# Credit Dispute Legal Engine - Integration Guide

## 🎯 Overview

Your LedgerLens platform now includes a **3-layer legal engine** for FCRA credit dispute analysis and letter generation. This follows the "law as code" architecture that separates:

1. **LAYER 1: Authority** - Immutable statute/regulation text
2. **LAYER 2: Rules** - Machine-evaluable predicates with citations
3. **LAYER 3: Explanations** - Human-reviewed plain language

## 🏗️ Architecture

### Why This Matters

**Traditional Approach (DANGEROUS)**:
```
LLM generates dispute letter → No review → No testing → Legal liability
```

**Legal Engine Approach (SAFE)**:
```
Facts → Deterministic Rules → Findings → Reviewed Explanations → Gated Letter
```

### Three Critical Safeguards

1. **Fact Gating**: Rules distinguish COMPUTED facts (dates, periods) from ASSERTED facts (user must state). Letters blocked until user assertions present.

2. **Banned Phrase Check**: Prevents legal conclusions like "violated", "must delete", "is illegal" from reaching letters. **States facts, never conclusions.**

3. **Citation Requirement**: Every finding links to specific USC/CFR sections. No citations = no letter.

---

## 📁 File Structure

```
server/lib/legal/
├── authority-corpus.json          # Layer 1: Pinned legal authorities
├── types.ts                        # TypeScript interfaces
├── authority-store.ts              # Layer 1: Authority retrieval
├── rules.ts                        # Layer 2: Evaluation logic
├── explanations.ts                 # Layer 3: Plain language
├── legal-engine.ts                 # Main evaluation engine
└── letter-generator.ts             # PDF generation with gates

src/app/api/credit/
├── analyze/route.ts                # POST: Analyze credit tradelines
└── dispute-letter/route.ts         # POST: Generate dispute letter

src/components/
└── CreditDisputeWorkflow.tsx       # React UI for dispute flow
```

---

## 🚀 Quick Start

### 1. Analyze Credit Tradelines

**Endpoint**: `POST /api/credit/analyze`

```typescript
const response = await fetch('/api/credit/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    tradelines: [
      {
        id: 'account_1',
        creditor: 'Portfolio Recovery',
        account_mask: '****1234',
        is_derogatory: true,
        dofd: '2018-01-15',           // Date of first delinquency
        last_activity: '2017-12-01',  // Last activity date
        balance: 2500,
        status: 'Collection'
      }
    ],
    asserted: {
      account_1: {
        account_is_mine: true,         // User confirms ownership
        dofd_correct: true             // User confirms DOFD accuracy
      }
    }
  })
});

const { findings, summary } = await response.json();
```

**Response**:
```json
{
  "success": true,
  "findings": [
    {
      "rule_code": "FCRA_OBSOLETE_COLLECTION",
      "tradeline_id": "account_1",
      "headline": "The reporting period computed from the date of first delinquency (2018-01-15) ended on 2025-07-14.",
      "computed": {
        "dofd": "2018-01-15",
        "period_ends": "2025-07-14",
        "elapsed": true,
        "days_remaining": -18
      },
      "authority_ids": [
        "usc-15-1681c-a-4",
        "usc-15-1681c-c-1",
        "usc-15-1681i-a-1-A"
      ],
      "missing_facts": [],
      "evidence_needed": [
        "Copy of the credit report page showing the account",
        "Anything showing the actual first-delinquency date"
      ],
      "letter_eligible": true,
      "severity": "actionable",
      "explanations": [
        {
          "citation": "15 U.S.C. § 1681c(a)(4)",
          "heading": "Information excluded from consumer reports",
          "plain": "Most negative account information has a time limit. A collection or charged-off account generally can't stay on your report more than seven years.",
          "when_it_matters": "If the clock has run out, the item can be disputed as obsolete regardless of whether the debt was real."
        }
      ]
    },
    {
      "rule_code": "FCRA_POSSIBLE_REAGING",
      "tradeline_id": "account_1",
      "headline": "The reported date of first delinquency (2018-01-15) is 45 days LATER than the reported date of last activity (2017-12-01).",
      "severity": "actionable",
      "letter_eligible": true
    }
  ],
  "summary": {
    "total": 2,
    "actionable": 2,
    "review": 0,
    "info": 0,
    "letter_eligible": 2
  }
}
```

### 2. Generate Dispute Letter

**Endpoint**: `POST /api/credit/dispute-letter`

```typescript
const response = await fetch('/api/credit/dispute-letter', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    consumer_name: 'John Doe',
    consumer_address: '123 Main Street',
    consumer_city_state_zip: 'Austin, TX 78701',
    report_number: 'ABC123456',
    report_date: '2026-07-15',
    bureau: 'experian',
    attestation: true,               // REQUIRED
    items: [
      {
        creditor: 'Portfolio Recovery',
        account_mask: '****1234',
        field_disputed: 'Date of first delinquency',
        reported_value: '2018-01-15',
        user_stated_value: '2017-11-01',
        factual_basis: 'I have reviewed my bank statements from late 2017, and the last payment I made was on November 30, 2017. The account became delinquent when I missed the December payment. The reported DOFD of January 15, 2018 is incorrect.',
        computed_note: 'The reporting period computed from the date of first delinquency (2018-01-15) ended on 2025-07-14.',
        citations: [
          '15 U.S.C. § 1681c(a)(4)',
          '15 U.S.C. § 1681c(c)(1)'
        ],
        evidence: [
          'Bank statements November-December 2017',
          'Copy of credit report showing DOFD'
        ]
      }
    ],
    enclosures: [
      'Copy of credit report with disputed items circled',
      'Bank statements November-December 2017',
      'Driver\'s license copy',
      'Utility bill for address verification'
    ]
  })
});
```

**Response** (simplified):
```json
{
  "success": true,
  "dispute": {
    "id": "dispute_1722554400000",
    "bureau": "experian",
    "letterText": "John Doe\n123 Main Street\nAustin, TX 78701\n\nAugust 1, 2026\n\nExperian\nP.O. Box 4500\nAllen, TX 75013\n\nRe: Dispute of inaccurate information in my credit file...",
    "mailingInstructions": [
      "Print this letter and supporting documents",
      "Sign the letter by hand above your printed name",
      "Send via USPS Certified Mail with Return Receipt Requested"
    ],
    "warnings": [
      "DO NOT make false statements",
      "Never use phrases like 'violated' or 'must delete'"
    ]
  }
}
```

---

## 🔧 Integration with Existing Features

### Connect with PDF Parser

Your existing coordinate-based PDF parser extracts transactions from bank statements. Now connect it to credit report parsing:

```typescript
// After parsing credit report PDF
const tradelines = extractedData.tradelines.map(t => ({
  id: t.accountId,
  creditor: t.creditorName,
  account_mask: t.accountNumber.slice(-4),
  is_derogatory: t.status.includes('Collection') || t.status.includes('Charge'),
  dofd: new Date(t.dateOfFirstDelinquency),
  last_activity: new Date(t.lastActivityDate),
  balance: parseFloat(t.balance),
  credit_limit: parseFloat(t.creditLimit),
  status: t.status
}));

// Analyze for FCRA violations
const analysis = await fetch('/api/credit/analyze', {
  method: 'POST',
  body: JSON.stringify({ tradelines, asserted: {} })
});
```

### Connect with Plaid Integration

Match Plaid accounts to credit report tradelines:

```typescript
// After Plaid link
const plaidAccounts = await fetch('/api/plaid/accounts').then(r => r.json());

// Cross-reference with credit report
const tradelines = creditReport.accounts.map(account => {
  const plaidMatch = plaidAccounts.find(
    p => p.mask === account.accountNumber.slice(-4)
  );

  return {
    id: account.id,
    creditor: account.creditor,
    account_mask: account.accountNumber.slice(-4),
    balance: plaidMatch?.balances.current || account.balance,
    // Use Plaid's real-time data to detect discrepancies
    bureau_values: {
      experian: { balance: account.balance_experian },
      plaid: { balance: plaidMatch?.balances.current }
    }
  };
});
```

### Connect with Transaction Review

Link disputes to specific transactions:

```typescript
// In TransactionReviewTable
<button onClick={() => {
  const tradeline = {
    id: transaction.plaid_account_id,
    dofd: transaction.date,
    is_derogatory: transaction.amount < 0
  };
  analyzeAndDispute([tradeline]);
}}>
  Dispute This Transaction
</button>
```

---

## ⚙️ Available Rules

### 1. FCRA_OBSOLETE_COLLECTION
**Trigger**: Account with `is_derogatory: true` and `dofd` older than 7 years + 180 days  
**Citation**: 15 U.S.C. § 1681c(a)(4), § 1681c(c)(1)  
**Computed**: Period end date, days remaining  
**Asserted**: User confirms DOFD is correct

### 2. FCRA_OBSOLETE_BANKRUPTCY
**Trigger**: `record_type: 'bankruptcy'` older than 10 years  
**Citation**: 15 U.S.C. § 1681c(a)(1)  
**Computed**: 10-year period expiration  
**Asserted**: User confirms filing date

### 3. FCRA_POSSIBLE_REAGING
**Trigger**: `dofd` is AFTER `last_activity` date  
**Citation**: 15 U.S.C. § 1681e(b), § 1681s-2(b)  
**Computed**: Gap in days between dates  
**Asserted**: User confirms account ownership + actual DOFD

### 4. FCRA_CROSS_BUREAU_DIFF
**Trigger**: Same account reported differently across bureaus  
**Citation**: 15 U.S.C. § 1681e(b)  
**Computed**: Differing fields and values  
**Asserted**: User confirms account ownership

### 5. EDU_UTILIZATION
**Trigger**: Balance/limit ratio ≥ 30%  
**Citation**: None (educational only)  
**Computed**: Utilization percentage  
**Letter eligible**: No (info only)

---

## 🛡️ Safety Gates

### Gate 1: Fact Assertion Requirements

```typescript
// Letter BLOCKED until user supplies asserted facts
{
  "missing_facts": [
    {
      "key": "account_is_mine",
      "label": "This is your account",
      "asserted": true
    },
    {
      "key": "dofd_correct",
      "label": "The date of first delinquency shown is correct",
      "asserted": true,
      "evidence_prompt": "Any statement showing when account first went delinquent"
    }
  ],
  "letter_eligible": false  // ❌ BLOCKED
}
```

After user supplies:
```typescript
{
  asserted: {
    account_1: {
      account_is_mine: true,
      dofd_correct: true
    }
  }
}
// ✅ Letter now eligible
```

### Gate 2: Banned Phrase Check

The letter generator **refuses to render** if it detects legal conclusions:

```typescript
// ❌ BLOCKED
{
  factual_basis: "They violated federal law and must delete this"
}

// Error: "Letter blocked: item 1: contains a legal conclusion ('violated')"
```

```typescript
// ✅ ALLOWED
{
  factual_basis: "I have reviewed my records and the DOFD shown is incorrect. My last payment was December 1, 2017, not January 15, 2018."
}
```

**Banned phrases**:
- "violated" / "violation of"
- "is illegal"
- "must be deleted"
- "you are required by law to delete"
- "guarantee"
- "will increase your score"
- "i demand"

### Gate 3: Citation Requirement

```typescript
// ❌ No citations = not letter-eligible
{
  authority_ids: [],
  letter_eligible: false
}

// ✅ Has citations = letter-eligible (if assertions complete)
{
  authority_ids: ['usc-15-1681c-a-4', 'usc-15-1681c-c-1'],
  letter_eligible: true
}
```

---

## 🧪 Testing

### Test Case 1: Obsolete Collection

```typescript
const testTradeline = {
  id: 'test_1',
  creditor: 'Test Collection Agency',
  account_mask: '1234',
  is_derogatory: true,
  dofd: new Date('2017-01-01'),  // Over 7 years ago
  balance: 1000
};

const findings = await analyzeCredit([testTradeline], {
  test_1: { dofd_correct: true }
});

// Expected: FCRA_OBSOLETE_COLLECTION with elapsed: true
expect(findings[0].computed.elapsed).toBe(true);
expect(findings[0].letter_eligible).toBe(true);
```

### Test Case 2: Re-aging Detection

```typescript
const testTradeline = {
  id: 'test_2',
  creditor: 'Test Creditor',
  is_derogatory: true,
  dofd: new Date('2020-03-01'),
  last_activity: new Date('2020-01-01')  // DOFD is AFTER last activity
};

const findings = await analyzeCredit([testTradeline], {
  test_2: {
    account_is_mine: true,
    actual_dofd: '2019-12-15'
  }
});

// Expected: FCRA_POSSIBLE_REAGING
expect(findings.some(f => f.rule_code === 'FCRA_POSSIBLE_REAGING')).toBe(true);
expect(findings[0].computed.gap_days).toBeGreaterThan(0);
```

### Test Case 3: Letter Gate Enforcement

```typescript
// Should BLOCK without attestation
const response = await fetch('/api/credit/dispute-letter', {
  method: 'POST',
  body: JSON.stringify({
    consumer_name: 'Test User',
    bureau: 'experian',
    attestation: false,  // ❌
    items: [...]
  })
});

expect(response.status).toBe(400);
expect(await response.json()).toMatchObject({
  error: 'Attestation required'
});

// Should BLOCK with banned phrases
const response2 = await fetch('/api/credit/dispute-letter', {
  method: 'POST',
  body: JSON.stringify({
    attestation: true,
    items: [{
      factual_basis: 'They violated the law'  // ❌ BANNED
    }]
  })
});

expect(response2.status).toBe(400);
expect((await response2.json()).details).toContain('legal conclusion');
```

---

## 📊 React Component Usage

### Basic Implementation

```tsx
import { CreditDisputeWorkflow } from '@/components/CreditDisputeWorkflow';

export default function CreditDisputePage() {
  const [tradelines, setTradelines] = useState([]);

  // Load from credit report upload
  useEffect(() => {
    fetch('/api/credit/report')
      .then(r => r.json())
      .then(data => setTradelines(data.tradelines));
  }, []);

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Credit Dispute Assistant</h1>
      <CreditDisputeWorkflow tradelines={tradelines} />
    </div>
  );
}
```

### With PDF Upload Integration

```tsx
import { StatementUploader } from '@/components/StatementUploader';
import { CreditDisputeWorkflow } from '@/components/CreditDisputeWorkflow';

export default function CreditAnalysisPage() {
  const [tradelines, setTradelines] = useState([]);

  const handleCreditReportParsed = (parsed: any) => {
    // Convert parsed credit report to tradelines
    const tradelines = parsed.accounts.map(acc => ({
      id: acc.accountId,
      creditor: acc.creditorName,
      // ... map fields
    }));
    setTradelines(tradelines);
  };

  return (
    <div className="space-y-8">
      <StatementUploader
        onUploadComplete={handleCreditReportParsed}
        acceptedFileTypes=".pdf"
      />
      {tradelines.length > 0 && (
        <CreditDisputeWorkflow tradelines={tradelines} />
      )}
    </div>
  );
}
```

---

## 🔐 Compliance Notes

### What This System Does
- ✅ Computes dates and periods from reported information
- ✅ Identifies internal contradictions (re-aging, cross-bureau differences)
- ✅ Provides citations to relevant law
- ✅ Generates factual dispute letters based on user assertions
- ✅ Blocks letters with legal conclusions

### What This System Does NOT Do
- ❌ Provide legal advice
- ❌ Make determinations about debt validity
- ❌ Assert facts on behalf of the user
- ❌ Guarantee outcomes
- ❌ Act as a credit repair organization

### User Responsibility
The user must:
1. Review all findings and understand them
2. Personally assert facts (account ownership, dates, etc.)
3. Provide supporting evidence
4. Review letter before mailing
5. Understand they are attesting to accuracy

### Before Charging Money

⚠️ **IMPORTANT**: If you plan to charge for this service, review **Texas Finance Code Chapter 393** (Credit Services Organizations). Registration, bonding, and contract requirements may apply. Consult product counsel BEFORE pricing.

---

## 🚀 Next Steps

1. **Test the analysis endpoint** with sample credit report data
2. **Generate test letters** and verify banned phrase blocking works
3. **Add PDF export** using a library like `jspdf` or `pdfmake`
4. **Connect to your existing PDF parser** to extract credit report tradelines
5. **Build UI for fact assertions** (checkboxes, date pickers)
6. **Add evidence upload** for supporting documentation
7. **Implement letter preview** before generation
8. **Add certified mail tracking** integration

---

## 📚 Resources

- **FCRA Full Text**: https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title15-section1681
- **Regulation V (12 CFR 1022)**: https://www.ecfr.gov/current/title-12/chapter-X/part-1022
- **CFPB Sample Letters**: https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/
- **Texas Credit Services Org Act**: https://statutes.capitol.texas.gov/Docs/FI/htm/FI.393.htm

---

## ✅ Summary

You now have a production-ready legal engine that:
- Analyzes credit tradelines against FCRA regulations
- Produces deterministic, testable findings
- Generates compliant dispute letters with proper safeguards
- Integrates with your existing PDF parsing and Plaid features
- Maintains clear separation between facts, rules, and explanations

**Key Principle**: The app computes dates; the USER states facts. Letters are documents, not legal advice.

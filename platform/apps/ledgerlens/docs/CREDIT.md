# Credit scoring + FCRA in LedgerLens

## Dual path (pick your lane)

| Lane | FCRA basis | Who to use | When |
|------|------------|------------|------|
| **Consumer-permissioned** | §604(a)(2) written instructions | **Array** (private-label FICO + all 3 bureaus) | User checks *their own* score |
| **Underwriting / lending** | Full permissible purpose + contract | CRS / iSoftpull / MicroBilt, or Experian at volume | You evaluate someone else |

There is no self-serve “sign up and get a credit score” bureau API. Real scores need a contract + purpose.

## What ships today (no bureau contract)

1. **`@platform/credit-score`** — liabilities → directional 300–850 proxy (public FICO 8-style weights) + pay-down simulator.
2. **`CreditPort`** (`src/ports/credit.ts`) — swap later for Array / Experian without rewriting UI.
3. **API** `POST /api/credit/estimate` — demo liabilities or your Plaid-shaped `accounts[]`.
4. **UI** `/workspace/credit` — estimate + simulator (labeled **not a bureau score**).
5. **`@platform/fcra-rules`** — bitemporal YAML (§611, §623, Reg V medical debt) + `POST /api/credit/fcra`.

## Wire Plaid next

Map `/liabilities/get` → `LiabilityAccount[]` and POST them to `/api/credit/estimate` (drop `useDemo`). Keep the proxy for thin-file / education UX even after Array is live.

## Real FICO later

1. Encode purpose + consent checks with `@platform/fcra-rules` before any pull.
2. Implement `CreditPort` adapter for Array (consumer lane) or a tri-bureau reseller (lending).
3. Request Plaid CRA product access only if you need Base Report / LendScore (cashflow CRA — not bureau).

## Commands

```bash
cd platform
pnpm install
pnpm --filter @platform/credit-score test
pnpm --filter @platform/fcra-rules test
pnpm --filter @platform/ledgerlens dev
```

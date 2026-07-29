# @platform/credit-score

Directional **FICO-proxy** from liability snapshots (Plaid `/liabilities/get`-shaped).

## What this is / isn't

| Is | Isn't |
|----|--------|
| Consumer education / "what if I pay $500" | A FICO® Score |
| Pure math from balances & limits | A consumer report under FCRA |
| Drop-in for LedgerLens until Array/Experian | A substitute for bureau contracts |

Real bureau scores still need FCRA permissible purpose + reseller (recommend **Array** for consumer-permissioned apps).

## Usage

```ts
import { estimateFromLiabilities, simulatePaydown } from '@platform/credit-score';

const estimate = estimateFromLiabilities(accounts);
const sim = simulatePaydown(accounts, 500);
```

## Dual path

1. **Now:** map Plaid liabilities → this package → UI.
2. **Later:** `CreditBureauPort` adapter for Array / Experian; gate with `@platform/fcra-rules`.

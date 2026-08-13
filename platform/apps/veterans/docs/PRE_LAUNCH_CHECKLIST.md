# Pre-launch checklist — Osaka Oaks · VeteransConnect

Companion to [`GOVCON_BUILD_REFERENCE.md`](./GOVCON_BUILD_REFERENCE.md).  
Last updated: August 2026

Status legend: ✅ built in repo · ⏳ needs your real SAM / counsel data · ☐ manual validation

## Content

| Item                                              | Status                                       |
| ------------------------------------------------- | -------------------------------------------- |
| Credentials strip above the fold, selectable text | ✅ `GovCredentialsStrip`                     |
| Capability Statement button in identity bar       | ✅                                           |
| Real UEI / CAGE / SAM entity URL                  | ⏳ `NEXT_PUBLIC_UEI` / `CAGE` / `SAM_*`      |
| Primary NAICS + size standard                     | ✅ NAICS in `company.ts`; size $ standard ⏳ |
| Only held certifications displayed                | ✅ `held: true` gate                         |
| Ungated capability statement (HTML)               | ✅ `/capability-statement`                   |
| 508-tagged PDF uploaded                           | ⏳ `public/` + `capabilityStatementPdf`      |
| Named Contracts + Technical POCs                  | ✅ names; ⏳ email/phone env                 |
| Contract vehicles honest                          | ✅ open market / teaming                     |
| `/government-contracting` vendor sheet            | ✅                                           |
| `/small-business` + Spiller / Coombs              | ✅                                           |
| CMMC/SPRS language current                        | ⏳ verify before publish                     |
| Counsel review of cert / size claims              | ☐                                            |

## Engineering

| Item                                   | Status                              |
| -------------------------------------- | ----------------------------------- |
| `npm run check:depth` (≤4 clicks)      | ✅                                  |
| `npm run ci:quick`                     | ✅ when run locally                 |
| `npm run test:a11y` (Playwright + axe) | ✅ script; ☐ install browsers + run |
| Keyboard walkthrough                   | ☐                                   |
| Screen reader spot-check               | ☐                                   |
| Five screen states on product views    | ⏳ partial                          |
| Zoom 200% marketing pages              | ☐                                   |
| Core Web Vitals on throttle            | ☐                                   |
| No LLM keys in `NEXT_PUBLIC_*`         | ✅                                  |
| `prefers-reduced-motion`               | ✅ `globals.css`                    |
| `/accessibility` page                  | ✅ (VPAT file ⏳)                   |
| Permission filters on RAG (when added) | ⏳ design in HOSTED_INFERENCE       |

## Validation

| Item                                     | Status |
| ---------------------------------------- | ------ |
| Five-user test: find UEI + NAICS &lt;15s | ☐      |
| No public AI chatbot as primary contact  | ✅     |

## Quick commands

```bash
npm run check:depth
npm run ci:quick
npx playwright install   # once
npm run test:a11y
```

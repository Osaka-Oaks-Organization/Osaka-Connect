# LedgerLens integration
Python sidecar for statement OCR, letters, and PII. The Next.js app is unchanged
as the UI: TypeScript ports live in `../src/engine/`, and `docker compose --profile engine up`
adds this stack beside the existing `ledgerlens` service (nothing is removed).

---


Statement ingestion → OCR cascade → parse → categorize → income/debt cross matrix.
Configured for **hybrid** deployment: local by default, cloud OCR as escalation only.

---

## Quick start

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec api python -c "from app.db import init_db; init_db()"
open http://localhost:8000/docs
```

Local dev without Docker (macOS):

```bash
brew install tesseract poppler qpdf postgresql@16
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Ubuntu:

```bash
sudo apt install -y tesseract-ocr tesseract-ocr-eng poppler-utils qpdf
```

Verify OCR is wired up before anything else:

```bash
tesseract --version && pdftoppm -v
```

---

## The cascade (your hybrid answer)

| Tier | Engine | Where | Cost | Trigger |
|---|---|---|---|---|
| 1 | pdfplumber text layer | local | free | always first |
| 2 | Tesseract 300dpi PSM 6 | local | free | page has < 100 chars of text |
| 3 | AWS Textract TABLES | cloud | ~$15/1k pg | **reconciliation failed** on that page |

Tier 3 is deliberately *not* triggered by "this page looks scanned." It fires
only when `reconcile.py` proves the arithmetic didn't close. On a mixed corpus
this routes roughly 5–15% of scanned pages to the cloud instead of 100%, and
gives you a defensible answer to "why did this document leave our network?"

Two independent gates must both be open: `ALLOW_CLOUD_OCR` (global policy) and
`documents.cloud_ocr_allowed` (per-document consent). Set the global flag to
`false` and the system degrades to fully local + human review queue.

---

## Build order

Do not build these out of order. Each one de-risks the next.

1. **`reconcile.py`** — already written. It's the quality gate; everything
   downstream trusts it. ✅
2. **`normalize.py`** — money and dates. ✅ (`to_cents` handles all four
   negation conventions; verified against 9 formats)
3. **`extract.py`** tier 1 only. Get 5 real statements from 2–3 issuers
   reconciling at 100% before you touch OCR.
4. **Issuer classifier** — fingerprint the first page against known header
   text, then dispatch to an issuer-specific column map. Generic parsing gets
   you to ~70%; per-issuer templates get you to ~97%. Budget one template per
   major issuer, they take about an hour each.
5. **Tier 2/3 OCR.** ✅ scaffolded
6. **`categorize.py`** — start with the seed rules, add an LLM layer only once
   you can measure what's falling through. ✅
7. **`matrix.py`** — recurrence, DTI, utilization, payoff. ✅
8. Review UI with PDF overlay (render `bbox` on the page image).

---

## Gotchas already handled

- **Transfers outrank income (priority 130).** A checking→savings transfer
  parsed as income inflates DTI's denominator and is the single most common
  scoring bug in this domain.
- **Biweekly ≠ twice monthly.** 26/12 = 2.1667 periods/month. Getting this
  wrong understates annual income ~8%.
- **Transaction-level dedupe** on `(last4, date, amount, description)`, not
  file hash — users upload overlapping periods and double-count income.
- **MM/DD dates with no year** roll over correctly across December.
- **Password-protected PDFs** — `unlock_pdf()`, banks ship these routinely.
- **Ruleless tables.** pdfplumber's default settings assume drawn borders;
  statements use whitespace alignment. See `TABLE_SETTINGS`.

---

## For the credit-repair use case

Three things the scaffold gives you specifically:

1. **Utilization from statement headers.** `credit_limit_cents` is printed on
   card statements. Utilization is ~30% of a FICO score and is the fastest
   lever a client has — faster than payment history, which only heals with time.
   `payoff_plan(method="utilization")` targets the card nearest the 30%
   threshold rather than the highest APR, because for score repair that buys
   more points per dollar.
2. **Derogatory markers.** NSF and late-fee counts over 12 months, extracted
   as first-class categories. More predictive than most expense lines.
3. **Traceable evidence.** Every transaction stores `page` + `bbox` + `tier`,
   so a disputed figure exports as a highlighted page from the original PDF.
   Under FCRA §611 a dispute backed by source documents is materially harder
   for a furnisher to dismiss as frivolous.

**Compliance constraint that changes the build, not just the paperwork:** if
you charge consumers for credit repair services, CROA prohibits collecting any
fee before services are fully performed. That means your billing has to be
milestone-triggered off completed work, not a signup charge — a schema and
state-machine decision, so decide it now rather than retrofitting. CROA also
requires a written contract with a 3-day cancellation right, which is an
onboarding flow, and most states add licensing/bonding on top. Worth an hour
with a consumer-finance attorney before you write the billing module. I'm not
one, and this isn't legal advice.

Also: never build a feature that disputes information the client knows to be
accurate, and steer well clear of anything resembling CPNs or "credit sweeps."
Both are fraud, and both are what regulators look for first in this sector.

---

## What's stubbed

`app/main.py` (FastAPI routes), `app/tasks.py` (Celery chain), and the issuer
template registry. The pipeline modules they orchestrate are complete and
tested.

---

# Phase 2 — legal corpus, disputes, forecast, dashboard

## Routes

| Route | Module | Job |
|---|---|---|
| `/dashboard` | `web/Dashboard.jsx` | Landing. Utilization, DTI, runway, monthly ledger |
| `/forecast` | `app/pipeline/forecast.py` | Daily cash projection + utilization paydown |
| `/disputes` | `app/letters/` | Basis selection → evidence binding → letter |
| `/corpus` | `app/legal/` | Pinned statute/reg versions + change watcher |

## Legal sources (all verified live, Aug 2026)

| Source | Covers | Key | Point-in-time |
|---|---|---|---|
| eCFR `versioner/v1` | Reg V (12 CFR 1022), Reg F (1006) | none | yes, true historical |
| govinfo `packages/USCODE-*` | FCRA, CROA, FDCPA (15 USC) | free api.data.gov | annual release points |
| Federal Register `api/v1` | change watcher | none | n/a |

```bash
# is my pinned CFR corpus stale?
curl -s "https://www.ecfr.gov/api/versioner/v1/titles.json" \
  | jq '.titles[] | select(.number==12) | {latest_amended_on, up_to_date_as_of}'

# fetch Regulation V as of a date  (PART level — title level returns the whole title and times out)
curl -s "https://www.ecfr.gov/api/versioner/v1/full/2026-08-19/title-12.xml?part=1022" -o regv.xml

# any final rule touching 12 CFR 1022 since we last pinned?
curl -s "https://www.federalregister.gov/api/v1/documents.json?conditions\[cfr\]\[title\]=12&conditions\[cfr\]\[part\]=1022&conditions\[type\]\[\]=RULE&order=newest&per_page=5" | jq '.results[].title'

# index USC title 15, then pull FCRA 611
export GOVINFO_API_KEY=...   # free at api.data.gov
curl -s "https://api.govinfo.gov/packages/USCODE-2024-title15/granules?pageSize=1000&offsetMark=*&api_key=$GOVINFO_API_KEY" | jq '.granules[].granuleId' | grep sec1681i
```

Add to `.env`: `GOVINFO_API_KEY=`. Allow-list `ecfr.gov`, `api.govinfo.gov`,
`federalregister.gov` for the worker's egress.

## Why sync-and-pin, not live fetch

A letter must cite the law as it stood the day it was sent. Live fetch at render
time means a letter's cited authority silently changes after the fact, the
generator has a network dependency in its critical path, and you can't
reconstruct what you told a consumer six months ago. Nightly sync → immutable
dated corpus → letters record `corpus_version`. The Federal Register watcher
tells you when to re-pin.

## The evidence gate

`app/letters/basis.py` refuses to render a claim whose required evidence isn't
linked. Verified behavior:

```
BLOCKED   'Account does not belong to the consumer' requires evidence of kind(s)
          ['consumer_attestation']
REFUSED   basis '609_no_contract' is refused: 15 USC 1681g is a file-disclosure
          right and says nothing of the kind
ALLOWED   Credit limit reported incorrectly or omitted | route: both
```

Three named refusals live in `REFUSED`: the 609/no-contract template, bulk
"dispute everything," and CPN/file-segregation. They're in the codebase so the
refusal is visible rather than an unexplained gap someone later "fixes."

This is a compliance control — 15 USC 1679b(a)(1) bars making or counselling an
untrue statement to a CRA, and liability there falls on the operator — but it's
also the better product. Unevidenced form letters get routed into automated
handling and dismissed cheaply. A dispute naming the specific field with the
source page attached is expensive to dismiss.

## Division of labour in a letter

```
TEMPLATE  structure, demands, every statutory citation
CORPUS    statute text, pinned and dated
LLM       ONE paragraph of factual narrative, from evidence rows only
```

`accept_narrative()` rejects any model output containing a citation, a deadline,
or a demand — verified. A hallucinated cite in a letter to a bureau is worse
than sending nothing.

## What forecast.py deliberately will not do

No score projection. FICO and VantageScore are proprietary and
version-fragmented; "+42 points by November" cannot be honestly computed from
statement data, and promising a specific result is the representation that draws
enforcement. The module projects the *input* — reported utilization — and marks
threshold crossings, which are provable. Show the lever, not a fabricated
outcome.

Cash flow is projected **daily**, not monthly. A household can close the month
ahead and still overdraft on the 3rd because rent lands before payroll; monthly
buckets hide exactly the failure you want to catch.

---

# Phase 3 — the extraction ladder as a provider registry

Phase 1 hardcoded three tiers. That was wrong: which rungs exist is a licence,
budget, and data-residency decision, so `app/pipeline/providers.py` makes the
ladder **data**. The orchestrator just walks it, escalating only on
reconciliation failure and only for the pages that failed.

## The rungs

| # | Provider | Local | Tables | Licence | Cost |
|---|---|---|---|---|---|
| 0 | pdfplumber | yes | good | MIT | free |
| 1 | ocrmypdf + tesseract | yes | none | MPL-2.0 / Apache-2.0 | free |
| 2 | PaddleOCR PP-StructureV3 | yes | **strong** | Apache-2.0 | free |
| 3 | Docling (TableFormer) | yes | **strong** | MIT | free |
| 4 | Adobe PDF Extract | no | best | commercial | **~2,500 pg/mo free** |
| 5 | AWS Textract | no | best | commercial | $ per page |

Three postures, set `EXTRACTION_LADDER` in `.env`:

- `airgapped` — rungs 0–3. Nothing leaves the host, costs nothing ever, larger review queue.
- `hybrid_free` — rungs 0–4. **Recommended.** Free and local three deep, then Adobe's free grant.
- `hybrid_paid` — adds Textract as a backstop once volume outgrows the grant.

## Why PP-Structure changes the design

The only reason to reach for a cloud OCR was that Tesseract returns words, not
columns — and column alignment *is* the problem in a statement. PP-StructureV3
runs layout analysis then a table-specific model that emits row/col structure,
locally, under Apache-2.0. Docling's TableFormer does the same and is better on
merged cells and multi-line headers, which is exactly what a
`Date | Description | Withdrawals | Deposits | Balance` header block is.

Keep both. They fail on different documents, and the reconciler tells you which
one won without you guessing.

Rung 1 is also a *preprocessor*, not just an OCR. `ocrmypdf --redo-ocr --deskew
--clean-final` writes a real text layer back into the PDF, so **rung 0 can then
run again** — a phone photo becomes a native-text PDF that pdfplumber reads
properly. `rung0_retry()` does this. It rescues a surprising share of scans
before any table model runs.

Use `--redo-ocr`, not `--force-ocr`: the latter rasterizes everything and
destroys good text layers.

## Licence traps — both excluded on purpose

Named in `providers.EXCLUDED` so the refusal is visible, and the ladder raises
if anyone adds them:

- **PyMuPDF / fitz — AGPL-3.0.** Section 13 triggers on *network* use, so a
  hosted SaaS must open-source or buy Artifex's commercial licence. It's the
  most-recommended fast PDF library on the internet and the single most common
  way a commercial product acquires copyleft exposure. Not imported anywhere
  here; `_subset()` in the Adobe adapter uses pypdf (BSD) deliberately.
- **Surya / Marker — GPL-3.0 code + Rail-M model licence.** Free for research
  and companies under $2M revenue; commercial use above that needs a paid
  licence. Best accuracy in the OSS field and still the wrong choice here.
- **Grafana / Metabase OSS — AGPL-3.0.** Fine as a *separate* internal ops
  tool. Do not embed in the product — the network clause reaches users.
- **Sentry — FSL/BSL, not OSI-approved.** Failed the Phase 5 criteria. Use
  OpenTelemetry (Apache-2.0) plus Postgres logs (or self-hosted GlitchTip).
- **Elasticsearch — SSPL.** Same category as the Redis exclusion. OpenSearch
  (Apache-2.0) if search is ever needed.
- **Highcharts — proprietary.** Free for non-commercial only. Insight cards
  use a hand-rolled SVG; charts later can use Recharts (MIT).

Verified guard:

```
KeyError: "unknown provider 'pymupdf' — excluded: AGPL-3.0.
           Network copyleft applies to hosted SaaS. Use pdfplumber + pypdf."
```

## Adobe free tier — the real math

500 Document Transactions/month, and **Extract bills 1 transaction per 5 pages**:

```
 1-page statement -> 1 transaction
 5-page statement -> 1 transaction
 6-page statement -> 2 transactions
12-page statement -> 3 transactions

at 6 pages average: 250 statements/month free
```

Because the reconciler sends only *failed* pages, you're spending transactions
on damage, not volume — batch suspect pages from one document into a single
≤5-page request or you'll pay 5 transactions for what should cost 1. Resets
00:00 UTC on the 1st. `providers.Budget` tracks the spend; track it, or you'll
discover the cap when a job fails at 2am on the 28th.

Adobe earns rung 4 because `structuredData.json` gives every element a
structural path:

```
//Document/Table[1]/TR[7]/TD[3]/P
```

A real row/column address rather than one inferred from pixel positions.
Gotcha handled in `parse_structured()`: Adobe omits `[1]` for the first
sibling, and treating a missing bracket as anything but index 1 silently
misaligns the whole table.

## Cloud free tiers compared

| Service | Free allowance | Verdict for statements |
|---|---|---|
| **Adobe PDF Extract** | 500 txn/mo ≈ 2,500 pages, perpetual | **Best.** Full documents, real table paths |
| Azure Doc Intelligence F0 | 500 pages/mo, perpetual | **Avoid** — see below |
| AWS Textract | free tier is time-limited, then paid | Fine as a paid backstop |
| Google Document AI | new-account credit, not perpetual | Trial only |

**Azure F0 is disqualified for this workload.** It processes only the first 2
pages of any multi-page document and *silently drops the rest with no
exception*. A 6-page statement returns pages 1–2, your reconciler reports
missing rows, and nothing points at the tier as the cause. Recorded in
`EXCLUDED`.

## Install

```bash
sudo apt install -y ocrmypdf unpaper pngquant ghostscript   # already in Dockerfile
pip install paddlepaddle paddleocr        # rung 2, CPU (paddlepaddle-gpu for CUDA)
pip install docling                       # rung 3
pip install pdfservices-sdk               # rung 4
```

Adobe credentials are free with no card at
https://developer.adobe.com/console — set `ADOBE_CLIENT_ID` / `ADOBE_CLIENT_SECRET`.

Rungs 2–4 are commented out in `requirements.txt`; PaddlePaddle and Docling
together add ~2GB to the image, so enable only the rungs your ladder uses.

---

# Phase 4 — user profiles

The profile is the highest-risk table in this system. Everything else holds
financial *summaries*; this holds SSN, DOB, address history, and ID scans —
the difference between a breach that leaks spending data and one that leaks
identity-theft kits. It's also what makes the letters work, since bureaus
require ID plus proof of address on every dispute.

## Tenancy — the distinction people collapse

```
Organization        your tenant (the firm)
  └─ User           someone who LOGS IN (staff, or the consumer)
       └─ Profile ── 1:1 ── Entity    the person the file is ABOUT
```

A specialist is a User with no Profile. A managed client is a Profile with no
User. Merge the two and "specialist Dana pulled up client Marcus's SSN" becomes
unrepresentable — which is precisely the event you most need in the audit log.
`Entity` already existed and owns the financial side; `Profile` attaches identity
and holds nothing financial.

## Encryption: envelope + AAD + blind index

Disk encryption doesn't help against the threat here, which is an attacker who
already has valid DB access. So:

```
master key (KMS in prod, env in dev)
  └─ wraps a per-profile DEK          rotate/shred one profile at a time
       └─ encrypts individual fields   AES-256-GCM, authenticated
```

**AAD binding** ties every ciphertext to `(profile_id, field_name)`. Verified:

```
decrypt (correct)  123456789
BLOCKED  moved to other profile -> auth failure, not silent wrong data
BLOCKED  moved to other field   -> auth failure, not silent wrong data
```

Without it, an attacker with DB *write* access swaps ciphertexts between rows
and the app happily returns someone else's SSN. GCM proves the bytes are
intact, not that they belong in this row.

**Blind index** solves "do we already have this SSN?" — you can't search GCM
ciphertext because it's randomized (same input, different output every time,
verified above). `HMAC-SHA256(index_key, normalized_value)` gives equality
lookup and duplicate detection without plaintext:

```
      '123-45-6789' -> a856a5a63de6f76a7e215c75a7a3016a
        '123456789' -> a856a5a63de6f76a7e215c75a7a3016a
    ' 123 45 6789 ' -> a856a5a63de6f76a7e215c75a7a3016a   normalize first
        '987654321' -> 181113d3ad5807d5f7e704cba9afcec3
```

The index key must be a **separate secret in a separate store**. A bare
SHA-256 of a 9-digit SSN is brute-forced in seconds — the keyed HMAC is what
makes this safe, not the hash. An attacker with the index key alone can confirm
guesses but not decrypt.

## Field sensitivity is split on purpose

| Storage | Fields | Why |
|---|---|---|
| plaintext | name, `ssn_last4`, `dob_year` | needed on every screen, low marginal harm |
| encrypted | full SSN, full DOB | needed rarely, catastrophic in bulk |
| blind index | ssn, dob, email | searchable without plaintext |

`to_letter_consumer()` deliberately uses `ssn_last4` and never decrypts the full
SSN — that's what the template prints, so the full value stays out of a code
path that renders to PDF and goes in the post.

## One door for PII

Nothing outside `profile/service.py` touches `ssn_encrypted` or `dek_wrapped`.
`reveal_pii()` requires an actor, a `Purpose`, and writes the audit row *before*
returning. Make it the only path and the audit log is complete by construction —
you never have to remember to log, because no path skips it.

Purposes are modelled on FCRA's permissible-purpose idea: not "may this user
read data" but "why, for this record, right now." That turns the audit log from
a list of reads into something reviewable.

Returns a `Redacted` wrapper so accidental logging is loud:

```
f-string  -> •••-••-6789
log line  -> user ssn is •••-••-6789
.reveal() -> 123456789      <- greppable, and only reached after an audit row
```

## Consent is an event log, never a boolean

CROA needs a written disclosure before any contract (1679c), a contract with
specific terms (1679d), and a 3-business-day cancellation right (1679e). A
boolean tells you current state and nothing else. If any of it is questioned you
must show *what* was agreed, *when*, and what the document said — so each
`Consent` row stores the document hash and version, and revocation is a new row.
`cancellable_until` is computed at signing and stored, not recomputed later from
a date and a guess at holidays. Wire in a federal holiday calendar before that
drives anything a consumer relies on.

`to_letter_consumer()` refuses to build a letter without a limited POA on file,
since the letter asserts authority over someone else's credit file.

## Deletion: crypto-shredding

Ciphertext lives in backups you can't practically rewrite. `crypto_shred()`
destroys the profile's DEK, which renders that ciphertext noise everywhere it
exists, then clears the plaintext columns. Per-profile DEKs are what make this
possible without touching anyone else's data. Legal hold beats deletion — check
it before calling.

## Setup

```bash
python -c "import os,base64;print(base64.b64encode(os.urandom(32)).decode())"  # run twice
# -> PROFILE_MASTER_KEY and PROFILE_INDEX_KEY, stored separately
pip install cryptography argon2-cffi
```

GLBA's Safeguards Rule treats credit repair firms as financial institutions and
requires MFA for anyone accessing customer information — `User.mfa_enrolled`
is a flag, but enforce it at the session layer, not with the flag.

---

# Phase 5 — the free stack

Every component, licence-audited. Nothing here requires a paid plan to run in
production.

## Licence traps — three defaults changed terms recently

| Component | Problem | Use instead |
|---|---|---|
| **Redis** | BSD only through **7.2.4**. The `redis:7` tag now resolves to 7.4.x = SSPLv1/RSALv2 (source-available, not OSI). Redis 8.x is tri-licensed AGPLv3/SSPL/RSALv2. | **Valkey** — Linux Foundation BSD-3 fork, wire-compatible, now the default in Fedora, Ubuntu 26.04 LTS, Debian 13 and Arch |
| **HashiCorp Vault** | Moved to BUSL 1.1 in 2023 | **OpenBao** — Linux Foundation fork, MPL-2.0, same transit API |
| **MinIO** | AGPL-3.0 | **SeaweedFS** (Apache-2.0), or Cloudflare R2 (10 GB free, no egress fees) |

Already excluded in earlier phases: **PyMuPDF** (AGPL-3.0, network copyleft),
**Surya/Marker** (GPL-3.0 + paid above $2M revenue).

`docker-compose.yml` has been corrected — it shipped with `redis:7-alpine` in
phase 1, which today pulls a source-available build. That's now Valkey.

## The stack

| Layer | Choice | Licence / cost |
|---|---|---|
| Database | PostgreSQL 16 | PostgreSQL Licence, free |
| Queue/broker | Valkey 8 | BSD-3, free |
| Task runner | Celery | BSD-3, free |
| API | FastAPI + Uvicorn | MIT/BSD, free |
| **KMS** | **OpenBao transit** | MPL-2.0, free |
| Passwords | argon2-cffi | MIT, free |
| MFA | pyotp (TOTP) + qrcode | MIT/BSD, free |
| Sessions | stdlib `secrets` + Postgres | free |
| PDF text | pdfplumber, pypdf | MIT/BSD, free |
| OCR | ocrmypdf, Tesseract | MPL-2.0 / Apache-2.0, free |
| Tables | PaddleOCR PP-StructureV3, Docling | Apache-2.0 / MIT, free |
| Cloud OCR | Adobe PDF Extract | ~2,500 pg/mo free |
| Legal corpus | eCFR, Federal Register | keyless, public domain |
| US Code | govinfo | free api.data.gov key |
| LLM | Ollama + Qwen2.5 7B | MIT + Apache-2.0, free, local |
| Letter PDF | WeasyPrint | BSD-3, free |
| Dev mail | Mailpit | MIT, free |
| Errors | OpenTelemetry + Postgres logs | Apache-2.0, free |
| Insights / goals | JSONLogic subset in-repo + PL/pgSQL | MIT / PostgreSQL, free |

Free hosting, if you don't self-host: **Oracle Cloud Always Free** (4 ARM cores
/ 24 GB — enough to run PaddleOCR comfortably), **Cloudflare Pages** for the
frontend, **Cloudflare R2** for blobs. Note **Vercel's Hobby tier forbids
commercial use** — a credit-repair SaaS on Hobby violates the ToS; use
Cloudflare Pages, which permits it.

## KMS: the gap from phase 4 is closed

`crypto._master_key()` read a raw key from the environment, which puts it in
process memory, shell history, CI logs and every `docker inspect`. Fine for dev,
not for SSNs. But AWS KMS bills ~$1/month per key, so "use KMS" wasn't a free
answer.

`profile/kms.py` makes the provider pluggable and defaults to **OpenBao
transit** — encryption-as-a-service where the master key never leaves the
OpenBao process. That's exactly the envelope pattern `crypto.py` already
implements, so it's a drop-in.

```bash
docker compose up -d openbao
export BAO_ADDR=http://localhost:8200 BAO_TOKEN=dev-root-token
bao secrets enable transit
bao write -f transit/keys/profile-dek type=aes256-gcm96
# rotation later — old versions still unwrap:
bao write -f transit/keys/profile-dek/rotate
```

`EnvProvider` raises if `APP_ENV=production`, so nobody ships dev keys by
forgetting to change a default. `OpenBaoProvider.rewrap()` re-encrypts old
ciphertext under the current key **without the DEK crossing the wire** — the
cheapest rotation path there is.

## Auth: build it, don't rent it

Hosted auth bills per monthly active user. You have dozens of staff logins and
need zero federation protocols. Verified working:

```
=== argon2id ===
  hash         $argon2id$v=19$m=65536,t=3,p=4$mAEW2o0Up1sQlMjYLNuvVQ$ ...
  correct pw   True
  wrong pw     False

=== TOTP — free MFA, no SMS spend ===
  code 610270 accepted : True    (step 59575274)
  same code replayed   : False   <- replay guard

=== opaque session tokens ===
  token -> client   61OJqfx09kaOgW4ojfCIhYIFncQCwNY7 ...
  sha256 -> db      c66d9f9d28c8ce70b50ad10f60aeac4a ... (DB leak = no live sessions)
```

Three deliberate choices:

- **Opaque tokens, not JWTs.** A JWT can't be revoked before it expires.
  "Cut off that specialist right now" — departing employee, lost laptop,
  suspected compromise — is a real requirement here, and `revoke_all_for_user()`
  is the operation a JWT cannot give you. Cost is one indexed query per request.
- **TOTP, not SMS.** GLBA's Safeguards Rule requires MFA for anyone touching
  customer information. SMS costs money per message and SIM-swap is precisely
  the attack to expect against a firm holding SSNs. TOTP is free, offline, and
  stronger. Add WebAuthn (`webauthn`, BSD-3) when you want passkeys.
- **MFA gates PII, structurally.** A session sits in `pending_mfa` until the
  second factor lands, and `resolve_actor()` returns `None` for it. Since
  `reveal_pii()` needs an `Actor`, an incomplete second factor cannot decrypt
  anything — the gate is in the type flow, not in a check someone can forget.

Encrypt `MfaSecret.secret_encrypted` with the same envelope as profile PII. A
TOTP seed is a credential; a leaked seeds table defeats your whole second factor.

If an enterprise client later demands SSO, the free OSS options are Keycloak,
Zitadel, or Ory Kratos (all Apache-2.0). Don't adopt one before someone asks —
each is another service to run and patch.

## LLM: local and free

The model only classifies merchant strings and drafts one narrative paragraph —
it never touches arithmetic or citations. That's well within a local 7B:

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b-instruct
```

Set `LLM_PROVIDER=ollama`. Statements stay on your hardware, which also removes
a data-residency conversation you'd otherwise have to have with clients.

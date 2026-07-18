---
title: Documents & Matrices — A Field Guide
subtitle: What to write, what to cross-reference, and what to refuse to maintain
tags:
  - architecture
  - governance
  - acquisition
  - systems-engineering
  - adr-input
status: reference
created: 2026-07-15
review-by: 2027-01-15
---

# Documents & matrices — a field guide

> [!abstract] TL;DR for the room
> **Documents are organized by altitude** — who reads them and what they decide. **Matrices are organized by crossing** — what two things intersect, and which cell is suspiciously empty. They are not the same tool and they don't substitute for each other.
>
> Every artifact here answers exactly one question for exactly one audience. The failure mode in complex organizations isn't too few documents — it's one document trying to serve four audiences, which serves none of them, and a matrix maintained by hand, which is confidently wrong within a quarter.
>
> **The governing rule, borrowed intact:** *never store a fact your tooling can derive.* It applies to matrices with more force than to prose, because a matrix looks authoritative even when it's stale.

---

## 0. The two organizing principles

### 0.1 Altitude — documents

An artifact fails when its altitude doesn't match its reader. An executive reading a 40-page design document does not decide faster; they delegate, and then nobody decides. A engineer handed a one-page memo at 3 a.m. cannot restore the service.

```mermaid
flowchart TB
    E["EXECUTIVE — decides and funds<br/>1–2 pages · 'approve or not, at what cost?'"]
    A["ARCHITECTURE — chooses and constrains<br/>1–15 pages · 'why this, not that?'"]
    G["ENGINEERING — builds and operates<br/>living · 'how do I run/fix it?'"]
    C["COMPLIANCE — evidences<br/>generated · 'prove the control works'"]
    E -->|"delegates within a budget"| A
    A -->|"constrains"| G
    G -->|"emits evidence"| C
    C -.->|"findings become risk"| E
```

The same decision exists at every altitude simultaneously. "Use Auth0 instead of Supabase Auth" is a line item in a memo, an ADR, a config file, and a control mapping. **Those are four renderings of one decision, not four decisions** — and only one of them is the source of truth. Pick which, then derive the rest.

### 0.2 Crossing — matrices

A matrix exists for one reason: **to make a blank cell visible.**

| The matrix | The blank cell that matters |
|---|---|
| Requirements × tests | A requirement nobody tests |
| Controls × evidence | A control you claim but can't prove |
| Entity × service | Two services writing the same table |
| Decision × role | A decision with two Deciders (or zero) |
| Section L "shall" × your response | The requirement you didn't answer |

> [!warning] If a matrix has no blank cells, it isn't telling you anything
> A fully-populated matrix is either (a) a genuinely finished piece of work, or (b) — far more often — a document someone filled in to satisfy a reviewer. The second kind is worse than nothing, because it converts "we don't know" into "we checked." Build the matrix to find the gap. If you're building it to show there is no gap, you've inverted the tool.

---
 

## 1. Documents, by altitude

### 1.1 The catalog

| Altitude | Document | Length | Answers | Lifespan | Owner |
|---|---|---|---|---|---|
| **Executive** | Decision memo (one-pager) | 1–2 pg | Approve or not, at what cost | Until decided | Sponsor |
| | Business case / **AoA** | 10–30 pg | Why this option over the others | Program life | PM |
| | Acquisition strategy | 15–40 pg | How we will buy it | Program life | KO/PM |
| | Roadmap + OKRs | 1 pg | What, by when | Quarterly | PM |
| | **RAID log** / risk register | Living | What could kill this | Continuous | PM |
| **Architecture** | **ADR** | 1–3 pg | What we decided, why not the alternatives | **Immutable once accepted** | Architect |
| | RFC / design doc | 5–15 pg | How we will build it | Until shipped, then archived | Author |
| | **ICD** (Interface Control Document) | Varies | The contract between A and B | Life of the interface | Both sides |
| | Reference architecture (C4 / DoDAF views) | Diagrams | The shape of it | Reviewed annually | Architect |
| | Threat model | 3–10 pg | How an attacker gets in | Per boundary change | Security |
| **Engineering** | README | 1 pg | What is this, how do I run it | Same PR as the code | Owning team |
| | Runbook | Living | It's 3 a.m. and this is broken | Continuous | On-call |
| | **SBOM** / provenance attestation | **Generated** | What's in it, who built it | Per build | The pipeline |
| | CHANGELOG | Living | What behavior changed | Continuous | Owning team |
| **Compliance** | **SSP** (System Security Plan) | 100+ pg | How the controls are implemented | ATO cycle | ISSO |
| | **POA&M** | Living | What's not done, and when | Continuous | ISSO |
| | SAR / ATO package | Varies | Is the residual risk accepted | 1–3 yr | AO |

Bolded rows are the ones that carry disproportionate weight for their page count.

---

### 1.2 Executive: the decision memo

**One page. If it needs two, the decision isn't ready.**

The purpose is not to inform. It is to **extract a decision from a person who will give you eight minutes.** Everything that isn't load-bearing on that decision belongs in the linked ADR.

> [!example]- Worked example — Auth0 vs. Supabase Auth
> **MEMO — Customer identity provider for the multi-tenant business app**
> **To:** Sponsor · **From:** Platform · **Date:** 2026-07-15 · **Decision needed by:** 2026-07-29
>
> **Ask:** Approve Auth0 as the customer identity plane. **$0 today; ~$X/mo at 25k MAU or on adding a third social login.**
>
> **Why now:** The Japan launch requires LINE. Auth0 ships a first-party LINE connection; Supabase Auth does not. Deciding after the schema lands costs a user migration.
>
> **Options considered:**
> | | Cost now | Cost at scale | LINE | Audit story | Recommend |
> |---|---|---|---|---|---|
> | **Auth0** | $0 | $X/mo | First-party | Intact (ADR-0001) | ✅ |
> | Supabase Auth | $0 | $0 | Build it yourself | **Breaks** — fifth plane, invisible to audit | ✗ |
> | Build in-house | $0 | ~2 eng-quarters | DIY | DIY | ✗ |
>
> **Risks if approved:** Free tier caps at 2 social connections (LINE + Google fills it). A third provider is a paid-plan decision. *Accepted — revisit at first paid tier.*
>
> **Risks if deferred:** Japan launch slips, or we ship a second bilingual login UI we then have to retire.
>
> **Detail:** ADR-0002 §"Why the substitution"
>
> — *One page. Three options. One recommendation. A number. A date.*

> [!failure] The anti-pattern
> The memo that reads *"we evaluated several options and recommend a phased approach to be determined in a follow-on analysis."* That is not a decision memo; it's a request for another meeting. If you can't name the recommendation, the cost, and the date, you're not ready to ask.

---

### 1.3 Architecture: the ADR

**One decision. One page or three. Immutable once accepted.**

The ADR's actual value is the section everyone skips writing: **the options you rejected and why.** In two years, when someone asks "why on earth are we on Auth0," the ADR is the difference between a five-minute answer and a three-week re-litigation.

| Section | Contains | The mistake |
|---|---|---|
| Status | Proposed / Accepted / Superseded by ADR-NNNN | Editing an accepted ADR instead of superseding it |
| Context | The forces. What changed. What's fixed. | Writing the solution here |
| Decision | One sentence, active voice, then the elaboration | Hedging — "we will likely prefer" |
| **Options considered** | **Each rejected option and the reason** | **Omitting it. This is the whole document.** |
| Consequences | What you now owe, including the bad parts | Only listing benefits |
| Open questions | What you're explicitly deferring, with a deadline | Pretending you decided |

> [!important] Immutability is the feature
> An ADR is a record of *what was decided given what was known then.* When it turns out wrong, you write ADR-0007 that supersedes ADR-0003. You do **not** edit ADR-0003, because then the record no longer explains why the code looks the way it does — and someone will "fix" the code to match a document that was rewritten after the fact.

> [!example]- Worked example — a Pugh matrix inside an ADR
> Options-considered sections get argued about. A Pugh matrix ends the argument by making the scoring explicit — the datum is the incumbent, everything else is better (+), same (0), or worse (−).
>
> **Datum: Oracle VM + Caddy (the previous recommendation)**
>
> | Criterion | Weight | *VM + Caddy* | Cloudflare Workers | Fly.io | AWS Lambda@Edge |
> |---|---|---|---|---|---|
> | US↔JP latency | 5 | *datum* | **+** | + | + |
> | Blue-green native | 4 | *datum* | **+** | 0 | − |
> | Free ceiling adequate | 3 | *datum* | 0 | − | − |
> | Ops burden | 4 | *datum* | **+** | 0 | 0 |
> | Idle-reclaim risk | 2 | *datum* | **+** | + | + |
> | **Weighted Σ** | | **0** | **+18** | **+4** | **−1** |
>
> Workers wins on latency and blue-green — the two criteria the Japan requirement created. The matrix isn't the decision; it's the *audit trail of the decision*, and it's three lines in the ADR rather than a standalone trade study nobody reads.
>
> **The honest caveat:** weights are where the judgment hides. Anyone can produce any answer by adjusting them. The matrix's value is that it forces you to *state* the weights, so a reviewer can attack them — which is exactly what should happen.

---

### 1.4 Architecture: the ICD

An ICD exists **only for interfaces you don't control both sides of.** Two modules in your monolith don't need one — the compiler is the ICD, and it's free, fast, and can't drift.

The moment the boundary becomes a network hop between independently deployed things, you owe a document, because you just gave up the type checker (per your repo-vs-runtime note: *a network call is a function call that acquired five new failure modes and lost its type checker*).

> [!example]- Worked example — ICD skeleton for a real external boundary
> **ICD-004 — VeteransConnect ↔ VA Benefits API**
>
> | Field | Value |
> |---|---|
> | Parties | Osaka Oaks (consumer) / VA (provider) |
> | Protocol | HTTPS/JSON, OAuth2 client credentials |
> | Versioning | URL path (`/v1/`); provider guarantees 12-mo deprecation notice |
> | Idempotency | `X-Idempotency-Key` required on POST; provider dedupes 24h |
> | Timeout / retry | 5s connect, 30s read; 3 retries, exponential + jitter; **no retry on 4xx** |
> | Rate limit | 60 rpm; 429 carries `Retry-After` — honor it |
> | Failure mode | Provider down → queue and degrade, **never 500 the caller** |
> | Data classification | PII. Field-level list in Appendix A. |
> | Change protocol | **Expand → migrate → contract.** Neither side breaks the other. |
> | Contract test | `tests/contract/va-benefits.pact.json`, runs in both CIs |
> | Escalation | VA API support, SLA 1 business day. Not a pager path. |
>
> Everything in that table is a failure mode you now own. Writing it down is not bureaucracy; it's the price of the boundary, and it's cheaper to pay in a document than at 3 a.m.

---

### 1.5 Engineering: README vs. runbook

The distinction people collapse, and shouldn't:

| | README | Runbook |
|---|---|---|
| Reader | Someone who found the repo | Someone who got paged |
| Mood | Calm, curious | Stressed, 3 a.m., possibly not you |
| Answers | What is this? Why does it exist? How do I run it locally? | It's broken. What do I type? |
| Structure | Prose | **Numbered steps with exact commands** |
| Test | A new hire understands the app | A tired engineer restores service without waking anyone |

> [!tip] The runbook test
> Read your runbook out loud at 3 a.m., sober, having never seen the system. If any step is "investigate the issue" or "check the logs," it isn't a runbook step — it's a wish. The step is `kubectl logs -l app=x --since=15m | grep -i timeout`, and the next line says what each outcome means.

Both live **beside the code, in the same PR.** A note in a wiki cannot be reviewed alongside the change that invalidates it, so it will drift. That's structural, not a discipline problem.

---

### 1.6 Compliance: the artifacts nobody volunteers for

| Artifact | The real question | The trick |
|---|---|---|
| **SSP** | How is each control implemented in *this* system? | Generate from OSCAL + the manifests. Do not type it. |
| **SCTM** | Control → implementation → evidence | The blank cell is a finding you'll get anyway. Find it first. |
| **POA&M** | What's not done, who owns it, by when | An honest POA&M builds more trust than a clean SSP nobody believes |
| **SBOM** | What's in the artifact | **Generated by the build.** A hand-written SBOM is fiction |
| **VEX** | Which of those CVEs actually matter | The answer to "our image has 400 findings," and it's not "decompose the runtime" |

> [!note] The compliance inversion
> Compliance documents are the *only* category where the document is the deliverable rather than the decision. Everywhere else, the artifact serves the work. Here, the artifact **is** the work product being purchased — an ATO is literally a decision made on the strength of the paperwork.
>
> This is why generating them from real sources matters more here than anywhere: an SSP that describes the system as designed rather than as deployed is not a documentation gap, it's a false statement to an Authorizing Official.

---

## 2. Matrices, by crossing

### 2.1 Decision rights — who decides

| Matrix | Axes | Use when | Reality |
|---|---|---|---|
| **RACI** | Task × role | Steady-state ops | Overused. Degrades to everyone-is-Consulted |
| **RAPID** | Decision × role | Big, contested decisions | Separates *Recommend* from *Decide* — the useful distinction |
| **DACI** | Decision × role | Most decisions | Lightweight RAPID. **Good default** |
| Power/interest grid | Influence × interest | Before a rollout | Tells you who to brief vs. merely inform |

> [!example]- Worked example — DACI for the identity decisions
> | Decision | **D**river | **A**pprover | **C**ontributors | **I**nformed |
> |---|---|---|---|---|
> | Customer IdP (Auth0) | Platform lead | Sponsor | Security, JP market lead | All eng |
> | Role model (membership, not `user.role`) | Architect | Platform lead | Security, DBA | All eng |
> | `myauth` — what it means | **unassigned ⚠** | — | — | — |
> | Login.gov vs ID.me vs both | Platform lead | Sponsor | Security, Legal (agreements) | All eng |
>
> **One Approver per row. Always.** Two Approvers is not consensus, it's a deadlock with extra meetings.
>
> The blank Driver row is the point of the exercise. A decision with no Driver doesn't get made — it gets *discovered*, six weeks late, by whoever hits it first.

> [!warning] RACI is usually the wrong tool
> RACI answers "who does the work." You already have a better answer that git enforces: **`CODEOWNERS` is a RACI that cannot rot.** If the question is genuinely "who decides," reach for DACI. Reserve RACI for situations where a reviewer demands the letters.

---

### 2.2 Traceability — does everything connect

| Matrix | Axes | Use when |
|---|---|---|
| **RTM** | Requirement × design × test | A customer will audit you |
| **SCTM** | NIST control × implementation × evidence | RMF / ATO. Mandatory |
| **Compliance matrix** | RFP "shall" × your response location | Proposal response — see §3 |
| Test coverage matrix | Requirement × test × result | Before a milestone review |

> [!example]- Worked example — SCTM rows that tell the truth
> | Control | Requirement | Implementation | Evidence (derived) | Status |
> |---|---|---|---|---|
> | AC-2 | Account management | Okta lifecycle; SCIM deprovision | Okta system log export | Implemented |
> | AC-3 | Access enforcement | Postgres RLS on `organization_id` | CI test `rls_denies_cross_org` | Implemented |
> | AC-6 | Least privilege | IAM role scoped to `app.yaml` `permitted_actions` | `iam.schema.json` CI validation | Implemented |
> | AU-2 | Audit events | Every plane → Authentik | Authentik event query | Implemented |
> | **AU-9** | **Protect audit info** | **Authentik DB — no object-lock** | **⚠ none** | **POA&M-014** |
> | IA-2(1) | MFA for privileged | Okta AAL2 | Okta policy export | Implemented |
> | **IA-8** | **ID of non-org users** | **Login.gov IAL2** | **⚠ `acr` unverified in code** | **POA&M-015** |
>
> Two blank evidence cells, two POA&M items, and the second one is a *real* finding — declaring IAL2 while never checking the returned `acr` claim means the control is documented but not implemented. **The matrix found it. That's what it's for.**
>
> The point isn't the clean rows. It's that the exercise surfaced a genuine security gap that reads as compliant in prose.

---

### 2.3 Structure & integration — what touches what

| Matrix | Axes | Finds |
|---|---|---|
| **N² chart** | System × system (interfaces off-diagonal) | Every interface you now own |
| **DSM** | Module × module | Circular dependencies |
| **CRUD matrix** | Entity × service | **Data ownership violations** |
| Fit-gap | Required capability × product capability | Buy-vs-build truth |
| Capability→system (DoDAF SV-5) | Capability × system | Redundant systems in a portfolio |

> [!success] The CRUD matrix is the one to actually build
> If two services **W**rite the same entity, you don't have two services. You have a distributed monolith with extra latency — the mechanical version of the *"shared database schema → not independent"* smell test.
>
> | Entity | Auth svc | Billing svc | Reporting svc | Resizer |
> |---|---|---|---|---|
> | `users` | **CRUD** | R | R | — |
> | `organizations` | **CRUD** | R | R | — |
> | `invoices` | — | **CRUD** | R | — |
> | `images` | — | — | R | **CRUD** |
> | `audit_logs` | C | C | R | C |
> | ⚠ `subscriptions` | **U** | **CRUD** | R | — |
>
> Five clean rows and one violation. Two services write `subscriptions` → those two cannot deploy independently, cannot be rolled back independently, and share a failure domain. **Merge them, or move the write behind an API.** One glance, one finding.
>
> Best part: this matrix can be **generated** from your ORM schema and call graph. A generated CRUD matrix is true; a Confluence one describes 2024.

> [!example]- Worked example — N² chart
> Systems on the diagonal, interfaces in the cells. Row = source, column = destination.
>
> | | **Web** | **API** | **Auth0** | **Supabase** | **Authentik** |
> |---|---|---|---|---|---|
> | **Web** | ▉ | HTTPS/JSON | OIDC redirect | — | — |
> | **API** | JSON | ▉ | JWKS fetch | pg wire + RLS | — |
> | **Auth0** | id_token | — | ▉ | — | Log Stream webhook |
> | **Supabase** | — | rows | — | ▉ | — |
> | **Authentik** | — | — | — | — | ▉ |
>
> **Count the non-empty cells. That's how many contracts you own** — 8 here. Each one needs a timeout, a failure mode, and a version story. The N² chart's honest function is to make that number impossible to under-estimate before you commit to it.
>
> The scaling caveat: N² grows as N². It's excellent at 5–15 systems, useless at 40. Past that, use it per-subsystem or switch to a dependency graph.

---

### 2.4 Evaluation — which option

| Matrix | Axes | Use when |
|---|---|---|
| **Pugh** | Criterion × alternative, scored ± vs. a datum | Trade studies. Simple, hard to game |
| Weighted scoring | Criterion × weight × alternative | AoA, source selection |
| **Risk matrix (5×5)** | Probability × impact | Risk register. Mandated, misused |

> [!danger] The 5×5 risk matrix has a known pathology
> It invites arithmetic on ordinal scales. A "3" is not three times a "1," so multiplying probability × impact produces a number with no meaning that then gets sorted, prioritized, and briefed as though it does.
>
> Worse, it flattens **low-probability/catastrophic** into the same cell as **moderate/moderate** — and those two risks demand completely different responses (insure/avoid vs. manage).
>
> Use it because reviewers expect it. Do not let it be the actual reasoning. The reasoning goes in the RAID log's mitigation column, in words.

> [!example]- Worked example — RAID log rows
> | # | Type | Description | P | I | Owner | Mitigation | Trigger |
> |---|---|---|---|---|---|---|---|
> | R-01 | Risk | Login.gov sponsorship slips past launch | M | **H** | PM | Start agreement now; ID.me as fallback | No agreement by T−90d |
> | R-02 | Risk | Auth0 3rd social login forces paid tier | M | L | Platform | Budget $X; or say no to the 3rd | Feature request for Apple ID |
> | **A-01** | **Assumption** | **"myauth" is not a 5th identity plane** | — | **H** | **unassigned ⚠** | **Ask. Now.** | **Schema hardens** |
> | I-01 | Issue | `acr` not verified → IAL2 unenforced | — | **H** | Security | Patch validator; POA&M-015 | **Open now** |
> | D-01 | Dependency | LINE email permission approval | H | M | Platform | Design for absent email | JP launch |
>
> **Assumptions are the row people skip and the row that kills programs.** An assumption is a risk you've decided not to look at. A-01 is worth more attention than any of the risks above it, because if it's wrong, the identity schema is wrong, and the schema is what everything else keys on.

---

## 3. Acquisition — two sides of the same table

This is where the vocabulary diverges most sharply, and where you personally sit on **both** sides: ASWF is the buyer, Osaka Oaks is the seller.

| Phase | Government (buyer) produces | Contractor (seller) produces |
|---|---|---|
| Pre-solicitation | Market research report, Sources Sought / RFI, **acquisition strategy**, IGCE | Capability statement, RFI response, teaming agreements |
| Requirements | **SOO** (objectives) · **SOW** (method) · **PWS** (outcomes + measures), CDRLs + DIDs | Gap analysis vs. past performance |
| Solicitation | RFP with **Section L** (instructions) and **Section M** (evaluation criteria) | **Compliance matrix**, technical volume, past performance, pricing |
| Evaluation | Source selection plan, weighted scoring, competitive range | Clarifications, FPR |
| Execution | **QASP** (Quality Assurance Surveillance Plan) | CDRL deliverables, monthly status |

### 3.1 SOO vs. SOW vs. PWS — the choice that decides the program

| | **SOO** | **SOW** | **PWS** |
|---|---|---|---|
| States | Objectives only | **How** to do the work | **Outcomes** + how measured |
| Who designs the solution | Offeror | Government | Offeror |
| Best for | Innovation, unknown solution space | Well-understood, repetitive work | **Software. Most services.** |
| Failure mode | Offerors bid different things; hard to compare | **Contractually mandated waterfall** | Measures that don't measure anything |

> [!danger] The SOW trap in software
> A SOW written by someone who hasn't shipped software in a decade is how you get a contractually-mandated waterfall — where delivering working software *late* is compliant and delivering it *differently* is a breach. The contractor cannot fix this; they're obligated to the method.
>
> **Use a PWS.** State the outcome and the measure. Let the offeror bring the method. This is what every modern DoD software acquisition pathway pushes toward, and it's the single highest-leverage document choice in a software acquisition.

### 3.2 The compliance matrix *is* the proposal

> [!example]- Worked example — Section L/M compliance matrix
> | Sec. L ¶ | "Shall" statement | Vol/§/pg | Sec. M factor | Status |
> |---|---|---|---|---|
> | L.3.1.1 | Shall describe DevSecOps pipeline | II / 2.1 / 4 | Tech Approach | ✅ |
> | L.3.1.2 | Shall address container security | II / 2.3 / 9 | Tech Approach | ✅ |
> | L.3.1.3 | Shall provide SBOM approach | II / 2.4 / 12 | Tech Approach | ✅ |
> | **L.3.1.4** | **Shall describe ATO support** | **—** | **Tech Approach** | **⚠ GAP** |
> | L.3.2.1 | Shall provide 3 past performance refs | III / 1 / 1–6 | Past Perf | ✅ |
> | L.4.1 | Shall submit pricing per CLIN | IV / 1 | Price | ✅ |
>
> Evaluators score **with this table open.** They are reading many proposals against a rubric, under time pressure.
>
> This is the uncomfortable, non-cynical truth of source selection: **a technically superior proposal that is hard to trace loses to a mediocre one that is easy to score.** Not because evaluators are lazy — because they're obligated to score against Section M, and an unfindable answer is functionally an absent one. The matrix is how you make your answer findable. And the ⚠ row is how you find out you forgot something while there's still time.

### 3.3 The data rights matrix — the most consequential table nobody reads

> [!example]- Worked example
> | Deliverable | Rights asserted | Basis | Gov't may |
> |---|---|---|---|
> | Custom application code | **Government Purpose** | Mixed funding | Use, modify, share w/ other contractors for gov't purposes |
> | Pipeline templates | **Restricted** | Developed at private expense | Use on this program only |
> | SBOM / attestations | **Unlimited** | Deliverable data | Anything |
> | Documentation (this set) | **Unlimited** | Contract-funded | Anything |
> | Osaka Oaks IAM framework | **Restricted** | Pre-existing IP, asserted at proposal | Use as delivered; not re-compete it |
>
> In software acquisition this table determines whether the government is locked in for twenty years or can re-compete in three. It is routinely an afterthought and routinely the most consequential page in the package.
>
> **The assertion deadline is at proposal submission.** Rights not asserted then are, practically, rights surrendered — you cannot retroactively claw back restricted rights on something you already delivered without an assertion. If you take one thing from §3: know what you're asserting *before* you submit, not when the CDRL comes due.

---

## 4. What to actually build

> [!check] The minimum honest set for a complex integration program
> | Need | Build this | Not this |
> |---|---|---|
> | Decide | **ADR** per decision + a **one-page memo** for the exec | A 60-page architecture doc nobody finishes |
> | Assign | **`CODEOWNERS`** + **DACI** for open decisions | A RACI spreadsheet |
> | Integrate | **CRUD matrix** (generated) + **ICD** per *external* interface | An N² chart of 40 internal modules |
> | Trace | **SCTM** (you need it for ATO anyway) | A separate RTM that duplicates it |
> | Choose | **Pugh matrix** inside the ADR's Options-considered | A standalone trade study |
> | Operate | **Runbook** beside the code | A wiki |
> | Track | **RAID log**, assumptions row taken seriously | A 5×5 heatmap in a slide |

### 4.1 The through-line

Everything above collapses to one rule, and it's the same rule as the metadata note:

> [!important] A matrix that must be hand-maintained is already wrong
> | Hand-maintained | Derived equivalent | Why it's better |
> |---|---|---|
> | RACI spreadsheet | **`CODEOWNERS`** | Git enforces it; PRs fail without it |
> | Dependency matrix | **SBOM** | The build emits it |
> | CRUD matrix in Confluence | **Generated from the ORM schema** | Describes today, not 2024 |
> | SSP prose | **OSCAL + `app.yaml` manifests** | Describes deployed, not designed |
> | "Last reviewed: 2026-03-04" | **`git log -1`** | Cannot lie |
> | Service inventory | **Service registry / catalog job** | Regenerated in CI, fails if dirty |
>
> Documentation you have to remember to update is documentation that is already wrong. A **matrix** you have to remember to update is worse — it looks like evidence.

### 4.2 The pushback worth taking seriously

> [!warning] "My artifact is derived, so I don't need yours" does not survive a milestone review
> Mandated frameworks — DoDAF's fifty-odd views, full RACI, the 5×5, a 100-page SSP — exist because **reviewers** need them, and reviewers have their own obligations. Telling an AO that your SCTM is unnecessary because your CI enforces the controls is correct and will not work.
>
> The workable position is neither refusal nor duplication: **generate the mandated artifact from the real one.**
> - SCTM ← OSCAL + `app.yaml`
> - DoDAF SV-1 ← the actual service registry
> - RACI ← `CODEOWNERS`
> - SBOM ← the build
>
> You satisfy the reviewer and you never maintain a second truth. That's the whole game — and it's the only version of this that's still true a year after you write it.

---

## Appendix — quick reference

| I need to… | Document | Matrix |
|---|---|---|
| Get funding/approval | Decision memo | Pugh (in the memo) |
| Record why | ADR | Pugh (in Options considered) |
| Define an external boundary | ICD | N² (to count them) |
| Decide whether to split a service | ADR | **CRUD** |
| Know who decides | — | **DACI** |
| Prove a control works | SSP / SCTM | **SCTM** |
| Respond to an RFP | Technical volume | **Compliance matrix** + data rights |
| Buy software well | **PWS**, not SOW | Weighted scoring (Section M) |
| Restore service at 3 a.m. | **Runbook** | — |
| Know what's in the artifact | — | **SBOM** (generated) |
| Track what could kill us | **RAID log** | 5×5 (grudgingly) |

| Rule | Applies to |
|---|---|
| One audience per document | All |
| One Approver per decision | DACI |
| The blank cell is the point | All matrices |
| Immutable once accepted | ADR |
| Beside the code, same PR | README, runbook, ADR |
| Never store a derivable fact | **Everything** |
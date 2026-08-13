# Government Contracting Website Architecture

**For Osaka Oaks LLC · VeteransConnect**

Built for **Contracting Officers, Program Managers, Prime Contractors, and Teaming Partners**—not casual consumers.

---

## 🚫 Rule Zero: No Splash Page

Send users **directly to a functional, fast-loading landing page**. A splash/interstitial screen:

- Adds friction for busy COs operating under high workload
- Hurts mobile/accessibility (Section 508)
- Negatively impacts search indexing
- Hides verification information buyers are trying to find

**Exception:** Consent-to-monitoring banner if hosting CUI, but make it the hero, not a separate page.

---

## 1. Top Utility Header (GovCon Identity Bar)

**Persistent high-contrast banner above main navigation on every page.**

### What to Include

```tsx
<GovCredentialsStrip>
  UEI: [12-character SAM.gov ID] | CAGE: [5-character code] | SAM.gov: Active (exp. MM/YYYY) NAICS:
  541512 | Vehicles: [GSA Schedule / Open market / Teaming] [SDVOSB Badge] [8(a) Badge] [HUBZone
  Badge] [📄 Download Capability Statement]
</GovCredentialsStrip>
```

### Rules

- **Selectable text, never an image** — COs copy-paste your UEI
- Link SAM.gov status to your real SAM entity page
- Only list certifications you **hold** (not "pending" or "in progress")
- Use actual codes — misrepresenting socioeconomic status = FCA evidence risk

### Current Implementation

✅ File: `src/components/GovCredentialsStrip.tsx`  
✅ High-contrast navy background `#0b1624`  
✅ Meets WCAG AA contrast (10.2:1+)  
✅ Driven by `src/lib/company.ts` — single source of truth

---

## 2. Homepage Structure (Landing Page)

**Must answer within first screen:**

1. Who are you?
2. What do you provide?
3. Who do you serve?
4. Why should they contact you?

### Recommended Order

```
1. Hero Statement
   ├─ Headline: "Secure IT Solutions Built for Mission-Critical Operations"
   ├─ Subhead: "Osaka Oaks LLC delivers cloud, DevSecOps, identity, data,
   │            automation, and application-modernization services for
   │            government and commercial organizations."
   └─ CTAs: [View Capabilities] [Request Capability Brief] [Discuss Teaming]

2. Core Capabilities (4-6 high-level cards)
   ├─ Cloud & Platform Engineering
   ├─ DevSecOps & CI/CD
   ├─ Cybersecurity & Identity
   ├─ Data Engineering & AI
   ├─ Application Modernization
   └─ Technical Program Support

3. Government Contracting Data (quick-facts box)
   ├─ Legal name
   ├─ UEI / CAGE
   ├─ SAM status
   ├─ Business size
   ├─ Socioeconomic certs
   ├─ Primary NAICS
   ├─ PSC codes
   ├─ Geographic service
   ├─ Vehicles
   └─ Clearance

4. Differentiators
   ├─ Veteran experience
   ├─ Federal IT experience
   ├─ Security-minded engineering
   ├─ Rapid delivery
   └─ Dependable documentation

5. Selected Experience / Past Performance Teaser

6. Teaming & Subcontracting

7. VeteransConnect Product (if applicable)

8. Contact CTA
```

### Button Labels — Be Specific

❌ **Bad:** "Learn More" → Where does it go?  
✅ **Good:** "View Capabilities" → Clear destination  
✅ **Good:** "Request a Capability Brief" → Clear action  
✅ **Good:** "Discuss a Teaming Opportunity" → Clear intent

### Current Implementation

✅ File: `app/page.tsx`  
⚠️ **Action:** Update hero CTAs to match recommended labels  
⚠️ **Action:** Reorder sections to match recommended flow

---

## 3. Essential Pages

### Page 1: Capabilities (`/capabilities`)

**Organize around customer problems, not technology lists.**

#### Pattern

```
Problem → Service → Deliverable → Outcome
```

#### Example

> **Problem:** Fragmented deployment processes slow releases  
> **Service:** Secure CI/CD pipelines, IaC, automated compliance checks  
> **Deliverables:** Pipeline templates, deployment runbooks, observability dashboards, transition docs  
> **Outcome:** 10x faster releases, 95% fewer manual errors

#### Service Groups

**Cloud & Platform Engineering**

- Kubernetes orchestration
- Infrastructure as code (Terraform, Pulumi)
- Cloud migration (AWS GovCloud, Azure Government)
- Platform automation
- Monitoring and observability (Prometheus, Grafana, Datadog)

**DevSecOps**

- CI/CD pipelines (GitLab CI, GitHub Actions, Jenkins)
- Software supply-chain security (SLSA, SBOM)
- Automated testing (unit, integration, E2E)
- Container security (Trivy, Snyk)
- Release management

**Identity & Access Management**

- Okta implementation
- CAC/PIV authentication
- SSO and federation (SAML, OIDC)
- RBAC and attribute-based access control
- Access governance and lifecycle management

**Data & AI**

- Data pipelines (Airflow, Dagster)
- Analytics platforms (Snowflake, Databricks)
- Document intelligence (OCR, extraction)
- LLM integration (RAG, structured output)
- AI-assisted workflows
- Retrieval and knowledge systems (pgvector, Weaviate)

**Application Modernization**

- Legacy-to-cloud migration
- API façades and gateways
- Strangler pattern refactoring
- Microservices decomposition
- Transition documentation and knowledge transfer

**Technical Program Support**

- Evidence packages for RMF/ATO
- Delivery governance frameworks
- Capture-ready documentation
- Compliance artifact generation

#### Current Implementation

✅ File: `app/capabilities/page.tsx`  
⚠️ **Action:** Add Problem → Service → Deliverable → Outcome pattern to each section

---

### Page 2: Government Contracting (`/government-contracting`)

**Built like a quick vendor-verification sheet. A CO should scan this in < 60 seconds.**

#### Required Elements

```markdown
# Government Contracting Information

## Company Identifiers

- Legal Name: Osaka Oaks LLC
- UEI: [12-character ID]
- CAGE: [5-character code]
- SAM.gov: [Active (exp. MM/YYYY) with link]
- DUNS: [Legacy reference if needed]

## Business Size & Socioeconomic Status

- Small Business under NAICS 541512 ($34.0M size standard)
- Service-Disabled Veteran-Owned Small Business (SDVOSB)
- [Other certifications: 8(a), HUBZone, WOSB, etc.]

## NAICS Codes (Primary)

- 541512 – Computer Systems Design Services
- 541511 – Custom Computer Programming Services
- 541519 – Other Computer Related Services
- 541513 – Computer Facilities Management Services
- 518210 – Data Processing, Hosting, and Related Services

## PSC Codes

- D302 – IT and Telecom - Systems Development
- D307 – IT and Telecom - IT Strategy and Architecture
- D399 – IT and Telecom - Other IT Services
- DA01 – IT and Telecom - Business Application Development
- DJ01 – IT and Telecom - Security and Compliance

## Core Capabilities

[4-6 sentence summary of technical focus areas]

## Differentiators

- [Bullet list of what sets you apart]

## Past Performance Summary

[High-level metrics or experience overview]

## Contracting Pathways

- Direct Contract: Open to compete on set-asides
- Subcontracting: Actively seeking prime partners
- Teaming Agreements: Joint Venture / Mentor-Protégé ready
- Contract Vehicles: [GSA MAS pending / Open market / etc.]

## Geographic Service Area

- National (remote + on-site)
- Primary: [Your state/region]
- Cleared facility: [If applicable]

## Security Clearance Capability

- Cleared personnel: [Number and levels]
- Facility clearance: [Level or "Sponsor-supported"]

## Point of Contact

- Name: [Contracts/Capture Lead]
- Title: [Title]
- Email: contracts@osakaoaks.com
- Phone: [Direct line]

## Downloads

- [📄 Capability Statement (PDF)]
- [📄 Corporate Overview]
- [📄 Past Performance Examples]
```

#### Current Implementation

✅ File: `app/government-contracting/page.tsx` (needs creation or enhancement)  
⚠️ **Action:** Create comprehensive government contracting page matching above structure

---

### Page 3: Capability Statement (`/capability-statement`)

**Must exist in TWO formats:**

1. **HTML version** — Accessible, indexable, fast
2. **PDF version** — Downloadable, one page

#### The One-Page Rule

**One page means one page.** Not a 12-page corporate autobiography.

#### Required Quadrants

```
┌────────────────────────┬────────────────────────┐
│ Company Data           │ Core Competencies      │
│ - UEI, CAGE, NAICS     │ - 5-7 bullet points    │
│ - SAM status           │ - In solicitation      │
│ - Contact POC          │   language             │
│ - Certs/set-asides     │                        │
└────────────────────────┴────────────────────────┘
┌────────────────────────┬────────────────────────┐
│ Past Performance       │ Differentiators        │
│ - 3 contracts/projects │ - Why you specifically │
│ - Agency, #, value,    │ - Team qualifications  │
│   scope, PoP           │ - Technical strengths  │
└────────────────────────┴────────────────────────┘
```

#### PDF Requirements

- **508-tagged** (real headings, alt text, reading order)
- **Descriptive filename:** `Osaka-Oaks-Capability-Statement-2026.pdf`
- **Under 2 MB**
- **Hosted on CDN** for fast download
- **Clickable hyperlinks** for UEI, CAGE, SAM.gov

#### Current Implementation

✅ File: `app/capability-statement/page.tsx`  
⚠️ **Action:** Generate PDF version with Section 508 tagging  
⚠️ **Action:** Ensure four-quadrant structure is clear

---

### Page 4: Past Performance (`/past-performance`)

**Even without prime-contract history, you can describe relevant experience carefully.**

#### Categories to Separate

1. **Corporate Past Performance**
   - Contracts held by Osaka Oaks LLC

2. **Founder / Key-Personnel Experience**
   - Work performed before or outside Osaka Oaks employment

3. **Commercial Projects**
   - Non-government work demonstrating capability

4. **Subcontracting Experience**
   - Support to primes on federal contracts

5. **Internal Prototypes / Demonstrations**
   - Self-funded capability demos

#### Required Disclaimer (When Applicable)

> **Personnel Experience Disclaimer:**  
> The experience below reflects work performed by Osaka Oaks LLC personnel before or outside their employment with Osaka Oaks LLC and is provided to demonstrate relevant individual qualifications. This does not represent corporate past performance.

#### For Each Example

```markdown
### [Project Name]

**Customer:** [Agency type or "Federal Civilian Agency (NDA)"]  
**Challenge:** [Problem statement]  
**Role:** [Prime / Sub / Personnel]  
**Technologies:** [Stack used]  
**Deliverables:** [What was produced]  
**Result:** [Measurable outcome]  
**Period:** [MM/YYYY - MM/YYYY]
```

#### What NOT to Publish

- ❌ Restricted customer details
- ❌ Internal system names
- ❌ Classified information
- ❌ Protected government data
- ❌ CPARS scores without permission

#### Current Implementation

✅ File: `app/past-performance/page.tsx`  
⚠️ **Action:** Add personnel experience disclaimer  
⚠️ **Action:** Structure examples with all required fields

---

### Page 5: Teaming & Subcontracting (`/small-business`)

**This page is especially useful while building direct contract history.**

#### Recommended Headline

> **A Technical Small-Business Partner for Federal IT Delivery**

#### Required Sections

**1. Services for Prime Contractors**

- What technical capabilities you bring
- Service areas (cloud, DevSecOps, identity, data, etc.)
- Labor categories available

**2. Preferred Teaming Arrangements**

- Subcontractor (preferred while building history)
- Joint Venture partner
- Mentor-Protégé Program participant
- Teaming Agreement / Subcontracting Plan support

**3. Operational Details**

- Geographic availability (national, remote, on-site)
- Cleared personnel availability
- Surge/rapid staffing capability
- Small business credit toward subcontracting goals

**4. Why Subcontract with Osaka Oaks**

- Nimble execution (small team, fast decisions)
- Specific technical niches (AI/ML, modern DevSecOps, identity)
- Strong compliance posture (NIST 800-171, CMMC self-assessment)
- Documentation and knowledge transfer focus

**5. Contact Form for Teaming**

- Separate form specifically for prime contractors
- Fields: Prime company, opportunity ID, NAICS, deadline, required capability

#### Current Implementation

✅ File: `app/small-business/page.tsx`  
⚠️ **Action:** Add "Why Subcontract" section  
⚠️ **Action:** Create teaming-specific contact form

---

### Page 6: About (`/about`)

**Government buyers care less about founder mythology, more about reliability.**

#### What to Include

**Company Mission**

- What drives the work
- Public service or veteran focus (if applicable)

**Leadership Background**

- Founders: Melvin Jarrel Spiller (CEO/Capture Lead), Shaun Coombs (CTO/Technical Operations)
- Military or public-service experience
- Federal IT experience
- Key technical qualifications

**Delivery Philosophy**

- How you approach projects
- Quality standards
- Documentation practices

**Ethics & Compliance Commitment**

- FAR/DFARS compliance
- Security practices (NIST 800-171, CMMC)
- Privacy and data protection

**Geographic Location**

- Primary office location
- Remote/distributed team capability

**Small-Business Status**

- Formal certifications
- Why small-business partnership matters

#### Tone

- **Professional and factual**
- Avoid: "Revolutionary," "World-class," "Game-changing"
- Use: "NIST-compliant," "Scalable," "Agile," "Secure," "Mission-focused"

#### Current Implementation

✅ File: `app/about/page.tsx`  
⚠️ **Action:** Update with leadership bios (Melvin & Shaun)  
⚠️ **Action:** Add federal IT experience highlights

---

### Page 7: Contact (`/contact`)

**Add separate inquiry choices for different buyer types.**

#### Inquiry Types (Dropdown or Radio Buttons)

1. **Government Opportunity**
   - For COs and government program managers

2. **Prime-Contractor Teaming**
   - For primes seeking small-business subs

3. **Subcontracting Inquiry**
   - For subcontracting opportunities

4. **Request Capability Statement**
   - Quick download path

5. **Commercial Services**
   - Non-government work

6. **General Inquiry**
   - Everything else

#### Form Fields

**Required:**

- Name
- Organization
- Government agency or company
- Work email
- Inquiry type
- Message

**Optional (for opportunities):**

- Opportunity or project name
- NAICS or solicitation number
- Response deadline
- Required capability
- Preferred contact method (email, phone, meeting)

#### Security Notice

> **Do not submit classified, controlled (CUI), export-controlled, procurement-sensitive, medical, or personally identifiable information through this public form.**

**For secure communications:** [Link to encrypted contact method or instructions]

#### Current Implementation

✅ File: `app/contact/page.tsx`  
⚠️ **Action:** Add inquiry type selector  
⚠️ **Action:** Add security notice above form  
⚠️ **Action:** Create separate fields for opportunity details

---

## 4. Trust Signals (What to Display)

### Use Real Indicators Only

✅ **Valid:**

- Active SAM.gov registration (with link)
- UEI and CAGE codes
- Veteran-owned status (when formally certified)
- Actual certifications (SDVOSB, 8(a), HUBZone, etc.)
- Contract vehicles (GSA Schedule, IDIQ, GWAC)
- Relevant partnerships or prime relationships
- Insurance coverage
- Professional certifications (AWS, Security+, PMP, etc.)
- Documented security practices (NIST 800-171 score)
- Privacy policy
- Accessibility statement (VPAT)

❌ **Invalid:**

- Decorative badges bought from the internet
- "Member" of generic business associations
- Fake testimonials
- Stock agency logos without permission
- Certifications "in progress" or "pending"

---

## 5. Accessibility (Section 508 / WCAG 2.2 AA)

**A government-facing site MUST be accessible from the start.**

### Required Elements

- ✅ Keyboard navigation (all interactive elements)
- ✅ Proper heading structure (`<h1>` → `<h2>` → `<h3>`, no skips)
- ✅ Form labels (programmatically linked)
- ✅ High contrast (4.5:1 text, 3:1 UI controls)
- ✅ Alternative text (descriptive, not decorative)
- ✅ Captions and transcripts (if video/audio)
- ✅ Visible focus indicators
- ✅ Accessible PDFs (tagged, reading order, headings)
- ✅ No essential content in images
- ✅ No autoplay video or flashing effects
- ✅ Responsive to 200% zoom (no horizontal scroll)
- ✅ Touch targets ≥24×24 CSS px (WCAG 2.2)

### Testing Tools

```bash
# Automated (catches ~30% of issues)
npm install -D @axe-core/playwright
npm run test:a11y

# Manual (required)
# - NVDA (Windows, free)
# - VoiceOver (Mac, built-in: ⌘+F5)
# - Keyboard-only navigation test
```

### Publish a VPAT

Create an **Accessibility Conformance Report (ACR)** using VPAT 2.5 Rev INT template.

**Location:** `/accessibility`  
**Include in:** Capability statement

#### Current Implementation

✅ Playwright + axe-core stubs exist  
⚠️ **Action:** Run full accessibility audit  
⚠️ **Action:** Create VPAT/ACR document  
⚠️ **Action:** Publish at `/accessibility`

---

## 6. Security & Privacy

**Weak security = awkward opening argument for an IT contractor.**

### Minimum Requirements

**Infrastructure:**

- ✅ HTTPS only (enforce)
- ✅ Security headers (CSP, HSTS, X-Frame-Options)
- ✅ Dependency scanning (Snyk, Dependabot)
- ✅ Server-side validation
- ✅ Spam protection (Cloudflare Turnstile, reCAPTCHA)
- ✅ MFA for administrators
- ✅ Restricted CMS/admin access
- ✅ Regular backups
- ✅ No public storage buckets
- ✅ No exposed API keys

**Privacy:**

- ✅ Clear privacy notice
- ✅ Minimal third-party trackers
- ✅ GDPR/CCPA compliance (if applicable)
- ✅ Cookie consent (if using analytics)

**Form Security Notice:**

> **Security Notice:** Do not submit classified, controlled, export-controlled, proprietary, or personally identifiable information through this form.

#### Current Implementation

✅ HTTPS enforced (Vercel)  
✅ Environment variables protected  
⚠️ **Action:** Add security headers to `next.config.js`  
⚠️ **Action:** Document security practices in `/security`

---

## 7. Content Strategy (Insights/Blog)

**Publish practical articles that demonstrate competence.**

### Good Topics

✅ **Technical Guides:**

- Modernizing legacy government applications
- Implementing CAC/PIV authentication with Okta
- Designing secure CI/CD pipelines for federal systems
- Applying zero-trust principles to application access
- Migrating Tableau or legacy reporting to cloud analytics
- Building auditable document-processing systems
- Securing AI-assisted government workflows
- Managing RBAC across multi-cloud platforms
- RMF/ATO evidence automation

✅ **Case Studies:**

- How we reduced deployment time by 10x for a federal agency
- Implementing NIST 800-171 controls in a small business
- Zero-downtime migration from on-prem to GovCloud

❌ **Avoid:**

- Generic AI-generated posts ("Five Reasons Cloud Is the Future")
- Marketing fluff without technical depth
- Opinion pieces on politics or policy
- Anything classified, CUI, or procurement-sensitive

### SEO Keywords to Target

- NAICS 541512 contractors
- SDVOSB IT services
- Federal DevSecOps contractors
- CMMC Level 2 contractors
- Government cloud migration
- CAC/PIV authentication implementation
- NIST 800-171 compliance services

---

## 8. Recommended Navigation

### Top Menu

```
Home | Capabilities | Government Contracting | Past Performance | Teaming | About | Insights | Contact
```

### Persistent Button

```
[📄 Download Capability Statement]
```

**Location:** Top-right header, visible on every page

### Footer Columns

**Column 1: Services**

- Cloud Engineering
- DevSecOps
- Cybersecurity
- Data & AI
- App Modernization

**Column 2: Contracting**

- Government Contracting
- Capability Statement
- Past Performance
- Contract Vehicles
- Small Business / Teaming

**Column 3: Company**

- About
- Leadership
- Careers
- Contact
- Insights/Blog

**Column 4: Legal & Compliance**

- Privacy Policy
- Accessibility (VPAT)
- Security Practices
- Terms of Service

#### Current Implementation

✅ Navigation structure matches recommendations  
✅ Capability Statement in header (GovCredentialsStrip)  
⚠️ **Action:** Add footer column structure

---

## 9. Performance Targets

**Government networks are slow and locked down. Budget your JavaScript.**

### Core Web Vitals

| Metric | Target  | Why                                  |
| ------ | ------- | ------------------------------------ |
| LCP    | ≤ 2.5s  | "Did it load?"                       |
| INP    | ≤ 200ms | "Did my click register?"             |
| CLS    | ≤ 0.1   | "Button didn't move while I clicked" |
| TTFB   | ≤ 0.8s  | Server response time                 |

### Optimization Strategies

- ✅ Next.js automatic code splitting
- ✅ Image optimization (`next/image`)
- ✅ Lazy-load non-critical components
- ✅ Minimize third-party scripts
- ✅ System fonts or preload custom fonts
- ✅ Capability Statement PDF on CDN
- ✅ Compress images (WebP with fallback)
- ✅ Cache static assets (1 year)

#### Current Implementation

✅ Next.js 14 App Router (code splitting)  
⚠️ **Action:** Optimize images  
⚠️ **Action:** Run Lighthouse audit  
⚠️ **Action:** Add CDN for PDF downloads

---

## 10. AI Integration (If Applicable)

**From your existing notes on secure AI workflows:**

### Server-Side Only

```typescript
// ✅ Good: API keys never reach browser
// app/api/llm/route.ts
export async function POST(req: Request) {
  const { prompt } = await req.json();
  const response = await openrouter.complete(prompt);
  return Response.json({ text: response });
}
```

```typescript
// ❌ Bad: Exposed to browser
const apiKey = process.env.VITE_OPENROUTER_KEY; // Don't prefix VITE_
```

### Constrained Decoding + Human Confirmation

```typescript
// Zod schema constrains LLM output
const InvoiceSchema = z.object({
  vendor: z.string(),
  total: z.number(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// Extract → validate → human confirms before save
const extracted = await generateObject({ schema: InvoiceSchema, prompt });
// Show in form for user approval before submission
```

### Permission Filters on Retrieval

```sql
-- Apply tenant_id filter to search queries
SELECT * FROM documents
WHERE tenant_id = $1 AND embedding <=> $2 < 0.3
LIMIT 10;
```

**Rule:** CASL in React is UX. Server RBAC is security. Apply permission filters to search queries, not just routes.

---

## 11. Contracting Officer Checklist (30-Second Test)

**Can a CO find these in 30 seconds?**

- [ ] UEI
- [ ] CAGE
- [ ] SAM.gov status
- [ ] Primary NAICS
- [ ] Set-aside eligibility (SDVOSB, 8(a), etc.)
- [ ] Core technical capabilities
- [ ] Contracts POC email
- [ ] Downloadable capability statement

**If any take >30 seconds, move them higher or make them more prominent.**

---

## Implementation Checklist

### Phase 1: Critical (Week 1)

- [ ] Update homepage hero with recommended headline
- [ ] Fix CTA button labels (be specific)
- [ ] Enhance government contracting page (full vendor sheet)
- [ ] Add personnel experience disclaimer to past performance
- [ ] Update about page with Melvin & Shaun bios

### Phase 2: Content (Week 2)

- [ ] Rewrite capabilities pages with Problem → Service → Deliverable → Outcome pattern
- [ ] Create PDF capability statement (508-tagged)
- [ ] Add "Why Subcontract" section to teaming page
- [ ] Create inquiry-type selector on contact form
- [ ] Add security notice to contact form

### Phase 3: Trust & Compliance (Week 3)

- [ ] Run full accessibility audit (axe + manual)
- [ ] Create VPAT/ACR document
- [ ] Document security practices
- [ ] Add security headers
- [ ] Optimize images and PDFs

### Phase 4: Content Strategy (Ongoing)

- [ ] Write first technical article
- [ ] Publish 1-2 articles per month
- [ ] Target SEO keywords (SDVOSB, NAICS 541512, etc.)
- [ ] Share on LinkedIn, govcon forums

---

## Key Principle: Build for Verification, Not Marketing

**Government contracting is an acquisition checklist, not a sales funnel.**

Contracting officers need to verify you are:

1. **Legitimate** (UEI, CAGE, SAM.gov)
2. **Compliant** (certifications, size standards)
3. **Eligible** (set-asides, NAICS match)
4. **Technically capable** (capabilities, past performance)

**Within 30-60 seconds.**

Everything else is noise.

---

**Last Updated:** 2026-08-03  
**Status:** Implementation Guide  
**Next Review:** Before external launch

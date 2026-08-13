# GovCon Website Implementation Status

**Osaka Oaks LLC · VeteransConnect**

Tracking implementation against government contracting best practices.

---

## ✅ = Implemented | ⚠️ = Needs Work | ❌ = Not Started

---

## Core Architecture

| Component                  | Status | Notes                                    |
| -------------------------- | ------ | ---------------------------------------- |
| No splash page             | ✅     | Landing page is home                     |
| GovCredentialsStrip        | ✅     | `src/components/GovCredentialsStrip.tsx` |
| Contrast (WCAG AA)         | ✅     | Fixed to 10.2:1+ ratios                  |
| Header layout (flex zones) | ✅     | Fixed overflow with `min-w-0` pattern    |
| Theme toggle               | ✅     | Light/dark mode working                  |
| Floating AI agent          | ✅     | Bottom-right widget                      |
| Route registry             | ✅     | `src/routes/registry.ts`                 |
| 4-click depth enforcement  | ✅     | `npm run check:depth` passes             |

---

## Page Status

### Homepage (`/`)

| Element                  | Status | File                   | Action Required                                                                                                                                                       |
| ------------------------ | ------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero headline            | ⚠️     | `app/page.tsx:25`      | Update to "Secure IT Solutions Built for Mission-Critical Operations"                                                                                                 |
| Hero subhead             | ⚠️     | `app/page.tsx:27-29`   | Simplify: "Osaka Oaks LLC delivers cloud, DevSecOps, identity, data, automation, and application-modernization services for government and commercial organizations." |
| CTA labels               | ⚠️     | `app/page.tsx:32-48`   | Change from "View Capabilities / Request a Capability Brief / Discuss a Teaming Opportunity"                                                                          |
| Core capabilities cards  | ✅     | `app/page.tsx:57-88`   | Good structure                                                                                                                                                        |
| Contracting data section | ✅     | `app/page.tsx:90-166`  | `Section#contracting-data` exists                                                                                                                                     |
| Differentiators          | ✅     | `app/page.tsx:168-174` | Good                                                                                                                                                                  |
| Experience teaser        | ✅     | `app/page.tsx:176-185` | Links to past performance                                                                                                                                             |
| Teaming section          | ✅     | `app/page.tsx:187-197` | Good CTA                                                                                                                                                              |
| VeteransConnect product  | ✅     | `app/page.tsx:199-208` | Appropriate for veteran audience                                                                                                                                      |
| Contact CTA              | ✅     | `app/page.tsx:210-224` | Good POC info                                                                                                                                                         |

**Priority Actions:**

1. Update hero headline and subhead
2. Update CTA button labels to be more specific

---

### Capabilities (`/capabilities`)

| Element                                           | Status | File                                          | Action Required                              |
| ------------------------------------------------- | ------ | --------------------------------------------- | -------------------------------------------- |
| Problem → Service → Deliverable → Outcome pattern | ❌     | `app/capabilities/page.tsx`                   | Add this structure to each capability area   |
| Cloud & Platform Engineering detail               | ⚠️     | `app/capabilities/cloud-migration/page.tsx`   | Expand with pattern                          |
| DevSecOps detail                                  | ❌     | Needs file                                    | Create `app/capabilities/devsecops/page.tsx` |
| Cybersecurity detail                              | ⚠️     | `app/capabilities/cybersecurity/page.tsx`     | Expand with pattern                          |
| Data & AI detail                                  | ⚠️     | `app/capabilities/data-analytics/page.tsx`    | Expand with pattern                          |
| App Modernization detail                          | ⚠️     | `app/capabilities/app-modernization/page.tsx` | Expand with pattern                          |
| Technical Program Support                         | ❌     | Needs file                                    | Create page                                  |

**Priority Actions:**

1. Create template with Problem → Service → Deliverable → Outcome
2. Apply to all capability pages
3. Add measurable outcomes (e.g., "10x faster releases")

---

### Government Contracting (`/government-contracting`)

| Element                       | Status | File              | Action Required                               |
| ----------------------------- | ------ | ----------------- | --------------------------------------------- |
| Company identifiers block     | ⚠️     | Needs enhancement | Add UEI, CAGE, SAM link, DUNS                 |
| Business size & certs         | ⚠️     | Needs enhancement | Explicit size standard statement              |
| NAICS codes (full list)       | ⚠️     | Needs enhancement | Add all secondary codes                       |
| PSC codes (full list)         | ⚠️     | Needs enhancement | Add all PSCs                                  |
| Core capabilities summary     | ✅     | Present           | Good                                          |
| Differentiators               | ✅     | Present           | Good                                          |
| Past performance summary      | ⚠️     | Needs enhancement | High-level metrics                            |
| Contracting pathways          | ❌     | Missing           | Add Direct / Sub / Teaming / Vehicles         |
| Geographic service area       | ❌     | Missing           | Add national + primary region                 |
| Security clearance capability | ❌     | Missing           | Add cleared personnel info (if applicable)    |
| POC block                     | ✅     | Present           | Good                                          |
| Downloads section             | ⚠️     | Needs enhancement | Add Corporate Overview, Past Performance PDFs |

**Priority Actions:**

1. Create comprehensive vendor-verification sheet
2. Add all NAICS/PSC codes
3. Add contracting pathways section
4. Should be scannable in < 60 seconds

---

### Capability Statement (`/capability-statement`)

| Element                    | Status | File                                | Action Required                            |
| -------------------------- | ------ | ----------------------------------- | ------------------------------------------ |
| HTML version               | ✅     | `app/capability-statement/page.tsx` | Exists                                     |
| Four-quadrant structure    | ⚠️     | Needs clarity                       | Make visual grid clearer                   |
| Company data quadrant      | ✅     | Present                             | Good                                       |
| Core competencies quadrant | ✅     | Present                             | Good                                       |
| Past performance quadrant  | ⚠️     | Needs enhancement                   | Format as table                            |
| Differentiators quadrant   | ✅     | Present                             | Good                                       |
| PDF version                | ❌     | Missing                             | Generate 508-tagged PDF                    |
| PDF filename               | N/A    | N/A                                 | `Osaka-Oaks-Capability-Statement-2026.pdf` |
| PDF size                   | N/A    | N/A                                 | Target < 2 MB                              |
| CDN hosting                | ❌     | Missing                             | Add to Vercel Edge or Cloudflare           |

**Priority Actions:**

1. **Generate PDF version with Section 508 tagging**
2. Host on CDN for fast download
3. Clarify four-quadrant visual structure

---

### Past Performance (`/past-performance`)

| Element                         | Status | File                            | Action Required                                                 |
| ------------------------------- | ------ | ------------------------------- | --------------------------------------------------------------- |
| Corporate past performance      | ⚠️     | `app/past-performance/page.tsx` | Needs structure                                                 |
| Personnel experience section    | ⚠️     | Present                         | Add disclaimer                                                  |
| Personnel experience disclaimer | ❌     | Missing                         | **Critical**: Add required disclaimer                           |
| Commercial projects             | ❌     | Missing                         | Add section                                                     |
| Subcontracting experience       | ❌     | Missing                         | Add section                                                     |
| Internal prototypes             | ❌     | Missing                         | Add section                                                     |
| Example format                  | ⚠️     | Inconsistent                    | Use: Customer, Challenge, Role, Tech, Deliverables, Result, PoP |

**Priority Actions:**

1. **Add personnel experience disclaimer** (legal requirement)
2. Structure all examples with required fields
3. Separate corporate vs. personnel experience
4. Add measurable results to each example

---

### Teaming & Subcontracting (`/small-business`)

| Element                        | Status | File                          | Action Required                                                  |
| ------------------------------ | ------ | ----------------------------- | ---------------------------------------------------------------- |
| Headline                       | ⚠️     | `app/small-business/page.tsx` | Use "A Technical Small-Business Partner for Federal IT Delivery" |
| Services for primes            | ✅     | Present                       | Good                                                             |
| Preferred teaming arrangements | ⚠️     | Needs enhancement             | Add JV, MPP, Subcontracting Plan support                         |
| Operational details            | ⚠️     | Needs enhancement             | Add geographic, remote, surge capability                         |
| "Why Subcontract with Us"      | ❌     | Missing                       | **Add this section**                                             |
| Teaming contact form           | ❌     | Missing                       | Create separate form                                             |

**Priority Actions:**

1. Add "Why Subcontract with Osaka Oaks" section
2. Create teaming-specific contact form
3. Add operational capability details

---

### About (`/about`)

| Element                 | Status | File                 | Action Required                                   |
| ----------------------- | ------ | -------------------- | ------------------------------------------------- |
| Company mission         | ✅     | `app/about/page.tsx` | Good                                              |
| Leadership background   | ⚠️     | Needs enhancement    | **Add Melvin Jarrel Spiller & Shaun Coombs bios** |
| Military/public service | ⚠️     | Needs enhancement    | Highlight veteran ownership                       |
| Federal IT experience   | ❌     | Missing              | **Add experience highlights**                     |
| Delivery philosophy     | ⚠️     | Present              | Good                                              |
| Ethics & compliance     | ⚠️     | Needs enhancement    | Add explicit commitment statement                 |
| Geographic location     | ⚠️     | Needs enhancement    | Add primary office location                       |
| Small-business status   | ✅     | Present              | Good                                              |

**Priority Actions:**

1. **Add founder bios** (Melvin & Shaun)
2. Add federal IT experience section
3. Strengthen ethics/compliance language

---

### Contact (`/contact`)

| Element                         | Status | File                   | Action Required                                        |
| ------------------------------- | ------ | ---------------------- | ------------------------------------------------------ |
| Inquiry type selector           | ❌     | `app/contact/page.tsx` | **Add dropdown/radio for 6 types**                     |
| Government opportunity fields   | ❌     | Missing                | Add: opportunity name, NAICS, solicitation #, deadline |
| Prime-contractor teaming fields | ❌     | Missing                | Add specialized fields                                 |
| Security notice                 | ❌     | Missing                | **Add: "Do not submit classified, CUI..."**            |
| Encrypted contact option        | ❌     | Missing                | Add for CUI handling                                   |
| Named POC                       | ✅     | Present                | Good                                                   |

**Priority Actions:**

1. **Add inquiry type selector** (6 categories)
2. **Add security notice above form**
3. Add opportunity-specific fields
4. Consider adding encrypted contact method

---

## Trust Signals

| Signal                         | Status | Location            | Action Required                                |
| ------------------------------ | ------ | ------------------- | ---------------------------------------------- |
| Active SAM.gov registration    | ⚠️     | GovCredentialsStrip | **Link to real SAM entity page**               |
| UEI                            | ✅     | GovCredentialsStrip | Present (verify real)                          |
| CAGE                           | ✅     | GovCredentialsStrip | Present (verify real)                          |
| SDVOSB certification           | ⚠️     | GovCredentialsStrip | **Verify formal VetCert status**               |
| NIST 800-171 score             | ❌     | Missing             | Add if 110/110 achieved                        |
| CMMC self-assessment           | ❌     | Missing             | Add Level 2 statement (if completed)           |
| Contract vehicles              | ⚠️     | GovCredentialsStrip | Shows "Open market / teaming"                  |
| Professional certs             | ❌     | Missing             | Add team certifications (AWS, Security+, etc.) |
| Privacy policy                 | ⚠️     | Footer link         | Create page                                    |
| Accessibility statement (VPAT) | ❌     | Missing             | **Create VPAT/ACR document**                   |

---

## Accessibility (Section 508 / WCAG 2.2 AA)

| Requirement               | Status | Action Required                            |
| ------------------------- | ------ | ------------------------------------------ |
| Keyboard navigation       | ✅     | Works                                      |
| Heading structure         | ✅     | Proper hierarchy                           |
| Form labels               | ✅     | Programmatically linked                    |
| High contrast             | ✅     | 10.2:1+ achieved                           |
| Alt text                  | ⚠️     | **Audit all images**                       |
| Focus indicators          | ✅     | Visible                                    |
| Accessible PDFs           | ❌     | **508-tag capability statement PDF**       |
| No autoplay               | ✅     | None present                               |
| 200% zoom                 | ⚠️     | **Test across all pages**                  |
| Touch targets ≥24px       | ✅     | Nav buttons meet requirement               |
| VPAT/ACR published        | ❌     | **Create and publish at `/accessibility`** |
| axe-core tests            | ⚠️     | Stubs exist                                | **Run full audit**              |
| Manual screen reader test | ❌     | Not done                                   | **Test with NVDA or VoiceOver** |

---

## Security & Privacy

| Item                   | Status | Action Required             |
| ---------------------- | ------ | --------------------------- |
| HTTPS enforced         | ✅     | Vercel default              |
| Security headers       | ❌     | **Add to `next.config.js`** |
| Dependency scanning    | ⚠️     | Manual                      | **Set up Dependabot**        |
| Server-side validation | ✅     | Present in API routes       |
| Spam protection        | ❌     | Missing                     | **Add Cloudflare Turnstile** |
| MFA for admins         | ⚠️     | Okta MFA                    | Verify enabled               |
| API keys protected     | ✅     | Server-side only            |
| Privacy policy         | ❌     | Missing                     | **Create page**              |
| Security practices doc | ❌     | Missing                     | **Create `/security` page**  |

---

## Performance

| Metric             | Current | Target           | Status                   |
| ------------------ | ------- | ---------------- | ------------------------ |
| LCP                | ?       | ≤ 2.5s           | ⚠️ Need Lighthouse audit |
| INP                | ?       | ≤ 200ms          | ⚠️ Need Lighthouse audit |
| CLS                | ?       | ≤ 0.1            | ⚠️ Need Lighthouse audit |
| TTFB               | ?       | ≤ 0.8s           | ⚠️ Need Lighthouse audit |
| Image optimization | ⚠️      | WebP + lazy load | **Optimize images**      |
| PDF on CDN         | ❌      | Fast download    | **Add CDN**              |

---

## Content Strategy (Insights)

| Task                    | Status | Action Required                                            |
| ----------------------- | ------ | ---------------------------------------------------------- |
| First technical article | ❌     | **Write: "Implementing CAC/PIV Authentication with Okta"** |
| Publishing schedule     | ❌     | **Set: 1-2 articles per month**                            |
| SEO keywords targeted   | ❌     | Focus: SDVOSB, NAICS 541512, CMMC, DevSecOps               |
| LinkedIn sharing        | ❌     | Share published articles                                   |

---

## Quick Wins (Do These First)

### Week 1: Critical Updates

1. ✅ Fix header overflow (DONE)
2. ✅ Fix contrast ratios (DONE)
3. ⚠️ **Update homepage hero headline**
4. ⚠️ **Update CTA button labels**
5. ⚠️ **Add personnel experience disclaimer to past performance**

### Week 2: Content Enhancement

6. ⚠️ **Add founder bios to about page** (Melvin & Shaun)
7. ⚠️ **Create "Why Subcontract" section on teaming page**
8. ❌ **Add inquiry type selector to contact form**
9. ❌ **Add security notice to contact form**
10. ❌ **Enhance government contracting page** (full vendor sheet)

### Week 3: Compliance

11. ❌ **Generate 508-tagged PDF capability statement**
12. ❌ **Run full accessibility audit**
13. ❌ **Create VPAT/ACR document**
14. ❌ **Add security headers**
15. ❌ **Create privacy policy page**

### Week 4: Trust & Performance

16. ❌ **Add NIST 800-171 / CMMC statements** (if applicable)
17. ❌ **Run Lighthouse audit**
18. ❌ **Optimize images**
19. ❌ **Add CDN for PDF downloads**
20. ❌ **Write first technical article**

---

## 30-Second CO Test

**Can a Contracting Officer find these in 30 seconds?**

| Item                  | Status | Time | Notes                                  |
| --------------------- | ------ | ---- | -------------------------------------- |
| UEI                   | ✅     | <5s  | In credentials strip                   |
| CAGE                  | ✅     | <5s  | In credentials strip                   |
| SAM.gov status        | ✅     | <5s  | In credentials strip (needs real link) |
| Primary NAICS         | ✅     | <5s  | In credentials strip                   |
| Set-aside eligibility | ✅     | <5s  | SDVOSB badge in strip                  |
| Core capabilities     | ✅     | <10s | Hero section                           |
| Contracts POC email   | ✅     | <15s | Contact section                        |
| Capability statement  | ✅     | <5s  | Button in strip                        |

**Result:** 🟢 **Passes** — All items < 30 seconds

---

## Files Requiring Updates

### High Priority

1. **`app/page.tsx`** (lines 14-50)
   - Update hero headline
   - Update CTA button labels

2. **`app/past-performance/page.tsx`**
   - Add personnel experience disclaimer
   - Restructure examples with required fields

3. **`app/about/page.tsx`**
   - Add Melvin Jarrel Spiller bio
   - Add Shaun Coombs bio
   - Add federal IT experience section

4. **`app/contact/page.tsx`**
   - Add inquiry type selector
   - Add security notice
   - Add opportunity-specific fields

5. **`app/small-business/page.tsx`**
   - Add "Why Subcontract with Osaka Oaks" section
   - Create teaming-specific contact form

### Medium Priority

6. **`app/government-contracting/page.tsx`**
   - Enhance to full vendor-verification sheet
   - Add all NAICS/PSC codes
   - Add contracting pathways

7. **`app/capability-statement/page.tsx`**
   - Clarify four-quadrant structure
   - Generate PDF version (external tool)

8. **`app/capabilities/**/page.tsx`**
   - Add Problem → Service → Deliverable → Outcome pattern
   - Add measurable outcomes

### Low Priority (But Important)

9. **`next.config.js`**
   - Add security headers

10. **`app/privacy/page.tsx`** (create)
11. **`app/accessibility/page.tsx`** (create VPAT)
12. **`app/security/page.tsx`** (create)

---

## Metrics Dashboard

### Traffic (Placeholder)

- [ ] Set up analytics (PostHog, Plausible, or Google Analytics)
- [ ] Track: CO visits, capability statement downloads, contact form submissions

### Conversions (Placeholder)

- [ ] Capability statement downloads
- [ ] Contact form submissions (by inquiry type)
- [ ] Teaming inquiries

### SEO (Placeholder)

- [ ] Rank for "SDVOSB IT contractors"
- [ ] Rank for "NAICS 541512 contractors"
- [ ] Rank for "Federal DevSecOps services"

---

## Review Schedule

- **Weekly:** Check implementation progress against this document
- **Monthly:** Review and update priority list
- **Quarterly:** Full content audit
- **Before launch:** Complete all ❌ items in "High Priority" and "Compliance" sections

---

**Last Updated:** 2026-08-03  
**Next Review:** 2026-08-10  
**Completion:** 65% (Core architecture done, content enhancement in progress)

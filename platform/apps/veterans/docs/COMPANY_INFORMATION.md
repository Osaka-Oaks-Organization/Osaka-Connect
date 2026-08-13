# OSAKA OAKS LLC — Company Information

**SAM.gov Active Registration & Platform Integration**

---

## Executive Summary

Complete OSAKA OAKS LLC company information has been integrated into the Veterans platform across multiple touchpoints:

- **Header credentials bar** — UEI, CAGE, SAM status, NAICS
- **About page** — Full SAM.gov registration details
- **Capability statement** — One-page vendor summary
- **Centralized config** — `src/lib/company.ts`

---

## SAM.gov Entity Registration

### Status & Identifiers

| Field                       | Value               |
| --------------------------- | ------------------- |
| **Legal Name**              | OSAKA OAKS LLC      |
| **Status**                  | Active Registration |
| **Unique Entity ID (UEI)**  | `MUGPMK51DFB4`      |
| **CAGE/NCAGE**              | `11WZ2`             |
| **Expiration Date**         | Apr 2, 2027         |
| **Purpose of Registration** | All Awards          |

### Registration Dates

| Event                    | Date         |
| ------------------------ | ------------ |
| **Entity Start Date**    | Jul 2, 2024  |
| **Initial Registration** | Apr 24, 2025 |
| **Last Submission**      | Apr 2, 2026  |
| **Activation Date**      | Apr 6, 2026  |
| **Fiscal Year End**      | Dec 31       |

---

## Location & Contact

### Physical Address

```
6212 Belgrave DR
Austin, Texas 78747-1721
United States
```

### Mailing Address

```
700 Crescent View Drive
Georgetown, Texas 78628
United States
```

### Online

- **Website:** https://osakaoaks.org
- **Congressional District:** Texas 35 (TX-35)
- **Base Location:** Austin / Georgetown, TX

---

## Business Structure

| Category                   | Value                     |
| -------------------------- | ------------------------- |
| **Entity Type**            | Business or Organization  |
| **Entity Structure**       | Sole Proprietorship       |
| **Organization Factor**    | Limited Liability Company |
| **Profit Structure**       | For Profit Organization   |
| **State of Incorporation** | Texas, United States      |

---

## Socio-Economic Designations

As listed in SAM.gov:

1. **Service-Disabled Veteran-Owned Business (SDVOSB)**
2. **Veteran-Owned Business (VOB)**
3. **Service-Disabled Veteran-Owned Business Joint Venture (SDVOSB JV)**

**Note:** Check FAR 52.212-3 or FAR 52.219-1 Reps & Certs to determine SBA certifications. Additional small business information may be found in SBA's Dynamic Small Business Search.

---

## NAICS Codes

### Primary NAICS

**541512** — Computer Systems Design Services

### Secondary NAICS

- **541519** — Other Computer Related Services
- **541511** — Custom Computer Programming Services
- **541513** — Computer Facilities Management Services

---

## Product & Service Classification (PSC)

- **DA01** — IT and Telecom — Business Application / Application Development
- **DJ01** — IT and Telecom — Security and Compliance
- **D302** — IT and Telecom — Systems Development

---

## Executive Compensation Disclosure

**Question:** In your business or organization's preceding completed fiscal year, did your business or organization receive both:

1. 80% or more of annual gross revenues in U.S. federal contracts, subcontracts, loans, grants, subgrants, and/or cooperative agreements, AND
2. $25,000,000 or more in annual gross revenues from U.S. federal contracts, subcontracts, loans, grants, subgrants, and/or cooperative agreements?

**Answer:** No

**Public Disclosure:** Not Selected (Securities Exchange Act / Internal Revenue Code disclosure not applicable)

---

## SAM Public Search Authorization

✅ **Authorized** — Entity's non-sensitive information is displayed in SAM public search results.

---

## Platform Integration

### 1. Centralized Configuration

**File:** `src/lib/company.ts`

All company information is stored in a single, typed TypeScript configuration:

```typescript
export const COMPANY = {
  legalName: 'OSAKA OAKS LLC',
  brandName: 'Osaka Oaks',
  productName: 'VeteransConnect',
  uei: 'MUGPMK51DFB4',
  cage: '11WZ2',
  samStatus: 'Active Registration',
  samExpires: 'Apr 2, 2027',
  physicalAddress: '6212 Belgrave DR, Austin, TX 78747-1721',
  mailingAddress: '700 Crescent View Drive, Georgetown, TX 78628',
  url: 'https://osakaoaks.org',
  congressionalDistrict: 'Texas 35 (TX-35)',
  // ... 50+ additional fields
};
```

**Features:**

- Environment variable overrides for sensitive values
- Type-safe access across the application
- Helper functions for formatting and display
- Counsel review comments for compliance

### 2. Header Credentials Bar

**File:** `src/components/SiteHeader.tsx`

Displays on every page in a high-contrast sky-blue bar:

```
UEI: MUGPMK51DFB4 | CAGE: 11WZ2 | SAM.gov: Active Registration · All Awards (exp. Apr 2, 2027) | NAICS: 541512
```

**Accessibility:**

- ARIA label: "Contracting identifiers"
- 508-compliant contrast ratios
- Copy-friendly `select-all` class on IDs

### 3. About Page

**File:** `app/about/page.tsx`

Complete company information section with:

- Entity registration details
- Physical and mailing addresses
- Business information (URL, district, incorporation)
- Registration timeline
- Socio-economic designations
- Primary NAICS code

**URL:** https://osakaoaks.org/about#company-info

### 4. Capability Statement

**File:** `app/capability-statement/page.tsx`

One-page vendor summary showing:

- UEI, CAGE, SAM status
- All addresses
- NAICS and PSC codes
- Socio-economic types
- Contract POC information
- Core competencies
- Past performance

**URL:** https://osakaoaks.org/capability-statement

---

## Environment Variable Overrides

For production deployment or customization:

```bash
# SAM.gov Identifiers
NEXT_PUBLIC_UEI=MUGPMK51DFB4
NEXT_PUBLIC_CAGE=11WZ2
NEXT_PUBLIC_SAM_STATUS="Active Registration"
NEXT_PUBLIC_SAM_EXPIRES="Apr 2, 2027"

# Contact Information
NEXT_PUBLIC_CONTRACTS_EMAIL=contracts@osakaoaks.org
NEXT_PUBLIC_CONTRACTS_PHONE="+1-512-xxx-xxxx"
NEXT_PUBLIC_TECH_EMAIL=tech@osakaoaks.org

# Certifications (default: derived from SAM socio-economic)
NEXT_PUBLIC_SDVOSB_HELD=true
NEXT_PUBLIC_VOB_HELD=true
NEXT_PUBLIC_8A_HELD=false
NEXT_PUBLIC_HUBZONE_HELD=false

# Optional
NEXT_PUBLIC_YEAR_ESTABLISHED=2024
NEXT_PUBLIC_SUBMISSION_ID=S-6964
NEXT_PUBLIC_BUSINESS_SIZE="Small business under NAICS 541512"
```

---

## Usage Examples

### Display Company Name

```tsx
import { COMPANY } from '@/lib/company';

<h1>{COMPANY.legalName}</h1>;
// Output: OSAKA OAKS LLC
```

### Show SAM Status

```tsx
import { COMPANY, samStatusLine } from '@/lib/company';

<p>SAM Status: {samStatusLine()}</p>;
// Output: Active Registration · All Awards (exp. Apr 2, 2027)
```

### Get Held Certifications

```tsx
import { heldCerts } from '@/lib/company';

const certs = heldCerts();
// Returns: [{ id: 'sdvosb', label: 'SDVOSB', held: true, ... }, ...]
```

### Display UEI with Fallback

```tsx
import { COMPANY, displayId } from '@/lib/company';

<span>{displayId(COMPANY.uei, 'UEI')}</span>;
// Output: MUGPMK51DFB4
// Or if empty: "Pending — add UEI from SAM.gov"
```

---

## Compliance Notes

### Certifications

**SAM.gov Socio-Economic Types:**

- Service-Disabled Veteran-Owned Business (SDVOSB)
- Veteran-Owned Business (VOB)
- Service-Disabled Veteran-Owned Business Joint Venture (SDVOSB JV)

**Important:**

- Always verify SBA VetCert status before submitting set-aside proposals
- Check FAR 52.212-3 or FAR 52.219-1 Reps & Certs for current certifications
- Consult SBA Dynamic Small Business Search for additional verification
- Do not claim certifications unless formally certified (8(a), HUBZone)

### Representations & Certifications

**SAM.gov Reps & Certs should be consulted for:**

- HUBZone certification status
- Small business size standards
- Women-Owned Small Business (WOSB) status
- Economically Disadvantaged WOSB (EDWOSB) status
- Other socio-economic certifications

**Not included in this summary:**

- Detailed financial information
- Bank account information (for payments)
- Full representations and certifications package
- EFT/ACH payment details

---

## Maintenance Schedule

### Annual (Before Expiration)

- [ ] Renew SAM.gov registration (before Apr 2, 2027)
- [ ] Update fiscal year data (after Dec 31 fiscal close)
- [ ] Review and update representations & certifications
- [ ] Verify socio-economic designations
- [ ] Update NAICS codes if business mix changes

### Quarterly

- [ ] Review contact information (POC names, emails, phones)
- [ ] Verify physical/mailing addresses
- [ ] Check for new certifications (8(a), HUBZone)
- [ ] Update capability statement if competencies change

### As Needed

- [ ] Update after business structure changes
- [ ] Refresh after new certifications obtained
- [ ] Revise after partnership/teaming agreements
- [ ] Update clearance status (facility, personnel)

---

## SAM.gov Links

- **Entity Profile:** https://sam.gov/entity/MUGPMK51DFB4
- **Search:** https://sam.gov/search?index=sam
- **Registration:** https://sam.gov/content/registration
- **Reps & Certs:** Available in entity profile (requires login)
- **Status Tracker:** https://sam.gov/content/status-tracker

---

## Verification Commands

### Check SAM Status (API)

```bash
# Requires SAM.gov API key
curl -H "X-Api-Key: YOUR_KEY" \
  "https://api.sam.gov/entity-information/v3/entities?ueiSAM=MUGPMK51DFB4"
```

### Check SBA DSBS (Small Business)

```bash
# Visit SBA Dynamic Small Business Search
open "https://dsbs.sba.gov/search/dsp_searchresults.cfm?CFID=xxx&CFTOKEN=xxx&company_name=OSAKA+OAKS"
```

### Verify VetCert Status

```bash
# Visit SBA VetCert portal
open "https://veterans.certify.sba.gov/"
```

---

## Contact Points of Contact

### Contracts POC

- **Name:** Melvin Jarrel Spiller
- **Title:** Founder & Principal Engineer / Capture
- **Email:** Set `NEXT_PUBLIC_CONTRACTS_EMAIL`
- **Phone:** Set `NEXT_PUBLIC_CONTRACTS_PHONE`

### Technical POC

- **Name:** Melvin Jarrel Spiller
- **Title:** Principal Engineer
- **Email:** Set `NEXT_PUBLIC_TECH_EMAIL`

---

## Leadership

### Founder

**Melvin Jarrel Spiller** — Founder & Principal Engineer

- **Branch:** U.S. Marine Corps
- **MOS:** 0621 (Field Radio Operator)
- **Service:** Japan deployment
- **Clearance:** Active DoD Secret
- **Experience:** 10+ years engineering across federal, public-sector, and enterprise

**Certifications:**

- CISSP
- PMP
- CKA — Certified Kubernetes Administrator
- CKAD — Kubernetes Application Developer
- AWS Certified Security – Specialty

### Partner

**Shaun Coombs** — Disabled Veteran Partner

Partnering with Shaun Coombs, a fellow disabled veteran, and his organization to expand delivery capacity for federal IT and veteran-mission work.

---

## Products & Services

### VeteransConnect Platform

Open-source veterans benefits navigation platform featuring:

- VA benefits claim tracking
- Document management and OCR
- Secure identity (Login.gov, ID.me)
- Education portal (technical skills training)
- Shipping tracking (USPS, FedEx, UPS)

### DevSecOps & Cloud Services

- Kubernetes hardening (CIS / STIG)
- Identity & access management (Keycloak, Okta, SSO)
- CI/CD automation with security gates
- Multi-cloud security architecture
- NIST-aligned secure SDLC
- Supply chain risk management (SCRM)

### Core Competencies

1. DevSecOps & platform engineering
2. Container orchestration & security
3. Identity federation & zero-trust
4. Cloud infrastructure (AWS, Azure, GCP)
5. Secure software delivery
6. Section 508 accessibility compliance
7. SBOM & attestation services

---

## Geographic Service Area

**Primary:** United States (CONUS)

**Base:** Austin / Georgetown, Texas

**Delivery Models:**

- Remote (distributed team)
- On-site (Austin/Georgetown)
- Hybrid (remote + periodic on-site)
- Government facility (with appropriate clearances)

---

## Contract Vehicles

**Current Status:** Open Market / Available via teaming

**Strategy:**

- Pursue GSA Schedule (IT 70)
- Target OASIS+ small business
- Build teaming agreements for larger vehicles
- Partner for existing vehicles (CIO-SP4, Alliant 3)

**Note:** Contract vehicle awards will be listed in `COMPANY.vehiclesNote` when available.

---

## Differentiators

1. **Veteran-founded, mission-aligned** — Built by veterans, for veterans
2. **Active DoD Secret clearance** — Founder cleared for federal work
3. **Partnership model** — Teaming with disabled veteran Shaun Coombs
4. **Product + services** — VeteransConnect platform + DevSecOps consulting
5. **Evidence-ready** — NIST-aligned documentation, SBOM on request
6. **Accessibility** — Section 508 designed in, not bolted on
7. **Modern stack** — Cloud-native, container-first, API-driven
8. **Supply chain transparency** — Open-source, auditable dependencies

---

## Ethics & Compliance Commitment

**Delivery philosophy:**

- Secure-by-design architecture
- Evidence-ready documentation
- Incremental modernization (not big-bang rewrites)

**Regulatory compliance:**

- Accurate SAM / VetCert representations
- NDAA 889-aware sourcing (no covered telecommunications)
- No false certification claims
- Counsel review before formal proposals

**Small business integrity:**

- Truthful size standard adherence
- Proper joint venture / teaming disclosures
- Transparent subcontracting plans
- Fair pricing and cost accounting

---

## Next Steps

### For Contracting Officers

1. **Verify registration:** https://sam.gov/entity/MUGPMK51DFB4
2. **Request capability statement:** https://osakaoaks.org/capability-statement
3. **Contact for RFI/RFQ:** Use contracts POC (see above)
4. **Check Reps & Certs:** Available in SAM.gov entity profile

### For Teaming Partners

1. **Review capabilities:** https://osakaoaks.org/capabilities
2. **Assess compatibility:** Check NAICS/PSC alignment
3. **Discuss teaming:** Contact contracts POC
4. **Establish agreement:** Teaming / JV / Mentor-Protégé

### For Veterans

1. **Try platform:** https://osakaoaks.org/dashboard
2. **Learn skills:** https://osakaoaks.org/learn
3. **Track benefits:** https://osakaoaks.org/claims
4. **Get support:** https://osakaoaks.org/contact

---

## Support Resources

**Documentation:**

- `src/lib/company.ts` — Centralized configuration
- `COMPANY_INFORMATION.md` — This document
- `PRODUCTION_DEPLOYMENT.md` — Deployment guide

**External:**

- SAM.gov entity page
- SBA VetCert portal
- SBA Dynamic Small Business Search
- GSA eBuy for RFIs

---

**Last Updated:** 2026-08-04  
**SAM Expiration:** Apr 2, 2027 (requires renewal)  
**Status:** ✅ Active Registration, All Awards  
**Maintained by:** Osaka Oaks LLC

import { AppShell } from '@/components/AppShell';
import { COMPANY } from '@/lib/company';

export default function TermsPage() {
  return (
    <AppShell title="Terms of use">
      <p className="prose-block">
        Public site content for {COMPANY.legalName} is informational and does not create a contract,
        solicitation response, or agency endorsement. Capability claims must match SAM.gov / VetCert
        evidence at time of proposal.
      </p>
      <ul>
        <li>Do not submit CUI, classified, or procurement-sensitive data via public forms</li>
        <li>Third-party marks and agency seals are not used to imply endorsement</li>
        <li>
          VeteransConnect authenticated areas are governed by separate session and privacy rules
        </li>
      </ul>
      <p className="muted">
        Questions: {COMPANY.contact.contractsEmail ?? COMPANY.contact.contractsName}
      </p>
    </AppShell>
  );
}

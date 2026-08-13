import { AppShell } from '@/components/AppShell';
import { COMPANY } from '@/lib/company';

export default function PrivacyPage() {
  return (
    <AppShell title="Privacy">
      <p className="prose-block">
        {COMPANY.legalName} minimizes collection on public pages. The {COMPANY.productName} app uses
        Login.gov / ID.me and a Profile Service; sessions carry person identifiers appropriate to
        the architecture — not VA tokens as app identity.
      </p>
      <ul>
        <li>HTTPS and secure cookie sessions for authenticated areas</li>
        <li>No LLM API keys in browser bundles</li>
        <li>Public forms must not collect classified or CUI data</li>
        <li>Hosted inference providers: prefer data_collection deny where available</li>
      </ul>
      <p className="muted">
        Contact {COMPANY.contact.contractsEmail ?? COMPANY.contact.contractsName} for privacy
        questions.
      </p>
    </AppShell>
  );
}

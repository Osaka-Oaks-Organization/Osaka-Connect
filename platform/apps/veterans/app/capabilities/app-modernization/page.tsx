import { AppShell } from '@/components/AppShell';

export default function AppModernizationPage() {
  return (
    <AppShell title="Application Modernization">
      <p className="prose-block">
        Modernize legacy government and enterprise applications with secure delivery pipelines,
        container platforms, and incremental strangler patterns — without big-bang rewrites.
      </p>
      <ul>
        <li>Legacy-to-cloud migration paths (AWS GovCloud / Azure Government)</li>
        <li>API façades, service extraction, and zero-downtime cutovers</li>
        <li>Automated testing, SBOM, and release evidence for auditors</li>
        <li>Transition documentation and knowledge transfer for agency teams</li>
      </ul>
    </AppShell>
  );
}

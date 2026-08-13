'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';

type ApiItem = {
  id: string;
  name: string;
  category: 'VA Lighthouse Sandbox' | 'Third-Party Services' | 'Internal';
  status: string;
  envHint?: string;
  description: string;
};

/** Catalog only — never embed API secrets in client bundles. */
const APIS: ApiItem[] = [
  {
    id: 'va-address-validation',
    name: 'Address Validation API',
    category: 'VA Lighthouse Sandbox',
    status: 'API key',
    envHint: 'VA_API_KEY_ADDRESS_VALIDATION',
    description: 'Validates and standardizes addresses against USPS data.',
  },
  {
    id: 'va-benefits-intake',
    name: 'Benefits Intake API',
    category: 'VA Lighthouse Sandbox',
    status: 'API key',
    envHint: 'VA_API_KEY_BENEFITS_INTAKE',
    description: 'Submit claim PDFs and evidence into VA intake queues.',
  },
  {
    id: 'va-forms',
    name: 'VA Forms API',
    category: 'VA Lighthouse Sandbox',
    status: 'API key',
    envHint: 'VA_API_KEY_VA_FORMS',
    description: 'Search and retrieve official VA form metadata.',
  },
  {
    id: 'va-veteran-confirmation',
    name: 'Veteran Confirmation API',
    category: 'VA Lighthouse Sandbox',
    status: 'API key',
    envHint: 'VA_API_KEY_VETERAN_CONFIRMATION',
    description: 'Confirms whether an individual is a verified U.S. Veteran.',
  },
  {
    id: 'va-facilities',
    name: 'VA Facilities API',
    category: 'VA Lighthouse Sandbox',
    status: 'API key',
    envHint: 'VA_API_KEY_VA_FACILITIES',
    description: 'Locations and services for VA hospitals and clinics.',
  },
  {
    id: 'va-benefits-claims',
    name: 'Benefits Claims API',
    category: 'VA Lighthouse Sandbox',
    status: 'OAuth',
    envHint: 'VA_OAUTH_CLIENT_ID_BENEFITS_CLAIMS',
    description: 'Query disability compensation claims (veteran-consented OAuth).',
  },
  {
    id: 'va-service-history',
    name: 'Service History & Eligibility',
    category: 'VA Lighthouse Sandbox',
    status: 'OAuth',
    envHint: 'VA_OAUTH_CLIENT_ID_VETERAN_SERVICE_HISTORY',
    description: 'Military service episodes and discharge status.',
  },
  {
    id: 'sam-gov-api',
    name: 'SAM.gov Public API',
    category: 'Third-Party Services',
    status: 'Rotation due',
    envHint: 'SAM_GOV_API_KEY',
    description: 'Entity / UEI lookup for OSAKA OAKS LLC (MUGPMK51DFB4).',
  },
  {
    id: 'data-gov-api',
    name: 'api.data.gov',
    category: 'Third-Party Services',
    status: 'Keys issued',
    envHint: 'DATA_GOV_API_KEY',
    description: 'Federal open data catalog keys.',
  },
  {
    id: 'spacexai-api',
    name: 'SpaceXAI API',
    category: 'Third-Party Services',
    status: 'Key issued',
    envHint: 'SPACEXAI_API_KEY',
    description: 'Multi-modal inference (coding, chat, image, video, voice).',
  },
];

export default function ApiServicesPage() {
  const [ready, setReady] = useState<Record<string, boolean>>({});

  const configuredLabel = (item: ApiItem) => {
    const map: Record<string, string> = {
      'va-veteran-confirmation': 'veteran-confirmation',
      'va-forms': 'va-forms',
      'va-facilities': 'va-facilities',
      'va-address-validation': 'address-validation',
      'va-benefits-intake': 'benefits-intake',
      'va-benefits-claims': 'benefits_claims_oauth',
      'va-service-history': 'service_history_oauth',
    };
    const key = map[item.id];
    if (!key) return item.status;
    return ready[key] ? 'Configured (server)' : 'Env unset';
  };

  useEffect(() => {
    fetch('/api/va/status')
      .then((r) => r.json())
      .then((j) => setReady(j.keys ?? j.apis ?? {}))
      .catch(() => setReady({}));
  }, []);

  return (
    <AppShell title="API service directory (staff)">
      <p className="muted">
        Staff-only catalog of Track B integrations. Secrets live in <code>.env.local</code> / Vercel
        — they are never rendered in the browser. Veterans use the customer portal (
        <code>/dashboard</code>), not this page.
      </p>
      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Auth</th>
              <th>Env var</th>
              <th>Runtime</th>
            </tr>
          </thead>
          <tbody>
            {APIS.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>
                    {item.description}
                  </div>
                </td>
                <td>{item.status}</td>
                <td>
                  <code>{item.envHint}</code>
                </td>
                <td>{configuredLabel(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

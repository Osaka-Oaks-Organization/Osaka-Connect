'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PortalLayout } from '@/components/PortalLayout';

interface VAService {
  id: string;
  service_name: string;
  service_slug: string;
  description: string;
  status: string;
  requires_ial2: boolean;
  requires_oauth: boolean;
  api_key_last_four?: string;
  environment: string;
}

const serviceIcons: Record<string, string> = {
  'address-validation': '📍',
  'appealable-issues': '📑',
  'appeals-status': '⚖️',
  'benefits-claims': '💼',
  'benefits-documents': '📄',
  'benefits-reference-data': '📊',
  'clinical-health-fhir': '🏥',
  'community-care-eligibility': '🏥',
  'legacy-appeals': '⚖️',
  'loan-review': '🏦',
  'patient-health-fhir': '🩺',
  'va-facilities': '🏛️',
  'va-forms': '📋',
  'veteran-confirmation': '✅',
  'veteran-service-history': '🎖️',
  'benefits-intake': '📥',
};

export default function VAServicesPage() {
  const [services, setServices] = useState<VAService[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'ial2'>('all');

  useEffect(() => {
    // TODO: Replace with actual API call
    // fetch('/api/va/services').then(r => r.json()).then(setServices);

    // Mock data for now
    const mockServices: VAService[] = [
      {
        id: '1',
        service_name: 'Address Validation API',
        service_slug: 'address-validation',
        description: 'Validate and standardize veteran addresses for accurate mail delivery',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'vU4',
        environment: 'sandbox',
      },
      {
        id: '2',
        service_name: 'Appealable Issues API',
        service_slug: 'appealable-issues',
        description: 'Retrieve issues that can be appealed from VA decisions',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '3',
        service_name: 'Appeals Status API',
        service_slug: 'appeals-status',
        description: 'Check the status of VA appeals and track progress',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '4',
        service_name: 'Benefits Claims API',
        service_slug: 'benefits-claims',
        description: 'Submit and track VA benefit claims digitally',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '5',
        service_name: 'Benefits Documents API',
        service_slug: 'benefits-documents',
        description: 'Upload and retrieve documents related to benefit claims',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '6',
        service_name: 'Benefits Reference Data API',
        service_slug: 'benefits-reference-data',
        description: 'Access reference data for claims processing and benefits',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '7',
        service_name: 'Clinical Health API (FHIR)',
        service_slug: 'clinical-health-fhir',
        description: 'Access clinical health records using FHIR standard',
        status: 'active',
        requires_ial2: true,
        requires_oauth: true,
        environment: 'sandbox',
      },
      {
        id: '8',
        service_name: 'Community Care Eligibility API',
        service_slug: 'community-care-eligibility',
        description: 'Check veteran eligibility for community care programs',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '9',
        service_name: 'Legacy Appeals API',
        service_slug: 'legacy-appeals',
        description: 'Integration with legacy appeals system',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '10',
        service_name: 'Loan Review API',
        service_slug: 'loan-review',
        description: 'VA loan guarantee review and processing',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '11',
        service_name: 'Patient Health API (FHIR)',
        service_slug: 'patient-health-fhir',
        description: 'Patient health data via FHIR standard',
        status: 'active',
        requires_ial2: true,
        requires_oauth: true,
        environment: 'sandbox',
      },
      {
        id: '12',
        service_name: 'VA Facilities API',
        service_slug: 'va-facilities',
        description: 'Find VA facilities, services, and contact information',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '13',
        service_name: 'VA Forms API',
        service_slug: 'va-forms',
        description: 'Access VA forms library and metadata',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'VYR',
        environment: 'sandbox',
      },
      {
        id: '14',
        service_name: 'Veteran Confirmation API',
        service_slug: 'veteran-confirmation',
        description: 'Confirm veteran status for third-party verification',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'VYq',
        environment: 'sandbox',
      },
      {
        id: '15',
        service_name: 'Veteran Service History API',
        service_slug: 'veteran-service-history',
        description: 'Military service history and eligibility information',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '16',
        service_name: 'Benefits Intake API',
        service_slug: 'benefits-intake',
        description: 'Submit benefit claims via digital document upload',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'wBU',
        environment: 'sandbox',
      },
    ];

    setServices(mockServices);
    setLoading(false);
  }, []);

  const filteredServices = services.filter((service) => {
    if (filter === 'active') return service.status === 'active';
    if (filter === 'ial2') return service.requires_ial2;
    return true;
  });

  return (
    <PortalLayout>
      <div className="va-services-page">
        <div className="page-header">
          <div>
            <h1>VA API Services</h1>
            <p className="page-description">
              Access 16 VA APIs for benefit claims, health records, service history, and more
            </p>
          </div>
          <div className="header-actions">
            <Link href="/portal/admin/api-keys" className="btn btn-ghost">
              Manage API Keys
            </Link>
            <Link href="/portal/admin/analytics" className="btn btn-primary">
              View Analytics
            </Link>
          </div>
        </div>

        <div className="filter-bar">
          <div className="filter-tabs">
            <button
              type="button"
              className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All Services ({services.length})
            </button>
            <button
              type="button"
              className={`filter-tab ${filter === 'active' ? 'active' : ''}`}
              onClick={() => setFilter('active')}
            >
              Active ({services.filter((s) => s.status === 'active').length})
            </button>
            <button
              type="button"
              className={`filter-tab ${filter === 'ial2' ? 'active' : ''}`}
              onClick={() => setFilter('ial2')}
            >
              Requires IAL2 ({services.filter((s) => s.requires_ial2).length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading VA services...</p>
          </div>
        ) : (
          <div className="services-grid">
            {filteredServices.map((service) => (
              <Link
                key={service.id}
                href={`/portal/api/${service.service_slug}`}
                className="service-card"
              >
                <div className="service-icon">{serviceIcons[service.service_slug] || '📡'}</div>
                <div className="service-content">
                  <h3 className="service-name">{service.service_name}</h3>
                  <p className="service-description">{service.description}</p>
                  <div className="service-meta">
                    {service.requires_ial2 && (
                      <span className="service-badge badge-ial2">IAL2 Required</span>
                    )}
                    {service.requires_oauth && (
                      <span className="service-badge badge-oauth">OAuth</span>
                    )}
                    {service.api_key_last_four && (
                      <span className="service-badge badge-key">
                        Key: ···{service.api_key_last_four}
                      </span>
                    )}
                    <span className="service-badge badge-env">{service.environment}</span>
                  </div>
                </div>
                <div className="service-arrow">→</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .va-services-page {
          max-width: 1400px;
          margin: 0 auto;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 32px;
          gap: 24px;
        }

        .page-header h1 {
          margin: 0 0 8px 0;
          font-size: 32px;
          font-weight: 700;
          color: #0f172a;
        }

        .page-description {
          margin: 0;
          font-size: 16px;
          color: #64748b;
        }

        .header-actions {
          display: flex;
          gap: 12px;
          flex-shrink: 0;
        }

        .btn {
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          text-decoration: none;
          display: inline-block;
          transition: all 0.15s ease;
        }

        .btn-primary {
          background: #0284c7;
          color: white;
          border: none;
        }

        .btn-primary:hover {
          background: #0369a1;
        }

        .btn-ghost {
          background: transparent;
          color: #0f172a;
          border: 1px solid #e2e8f0;
        }

        .btn-ghost:hover {
          background: #f8fafc;
          border-color: #cbd5e1;
        }

        .filter-bar {
          margin-bottom: 24px;
          padding: 16px;
          background: white;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
        }

        .filter-tabs {
          display: flex;
          gap: 8px;
        }

        .filter-tab {
          padding: 8px 16px;
          background: transparent;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 500;
          color: #64748b;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .filter-tab:hover {
          background: #f1f5f9;
          color: #0f172a;
        }

        .filter-tab.active {
          background: #0284c7;
          color: white;
        }

        .services-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
          gap: 20px;
        }

        .service-card {
          display: flex;
          gap: 16px;
          padding: 20px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          text-decoration: none;
          color: inherit;
          transition: all 0.2s ease;
          position: relative;
        }

        .service-card:hover {
          border-color: #0284c7;
          box-shadow: 0 4px 12px rgba(2, 132, 199, 0.1);
          transform: translateY(-2px);
        }

        .service-icon {
          font-size: 32px;
          flex-shrink: 0;
        }

        .service-content {
          flex: 1;
          min-width: 0;
        }

        .service-name {
          margin: 0 0 8px 0;
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
        }

        .service-description {
          margin: 0 0 12px 0;
          font-size: 14px;
          color: #64748b;
          line-height: 1.5;
        }

        .service-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .service-badge {
          display: inline-block;
          padding: 3px 8px;
          font-size: 11px;
          font-weight: 600;
          border-radius: 4px;
          text-transform: uppercase;
          letter-spacing: 0.025em;
        }

        .badge-ial2 {
          background: #fef3c7;
          color: #92400e;
        }

        .badge-oauth {
          background: #dbeafe;
          color: #1e40af;
        }

        .badge-key {
          background: #f3e8ff;
          color: #6b21a8;
        }

        .badge-env {
          background: #e0f2fe;
          color: #075985;
        }

        .service-arrow {
          font-size: 20px;
          color: #cbd5e1;
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }

        .service-card:hover .service-arrow {
          transform: translateX(4px);
          color: #0284c7;
        }

        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 80px 20px;
          color: #64748b;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #e2e8f0;
          border-top-color: #0284c7;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-bottom: 16px;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 768px) {
          .page-header {
            flex-direction: column;
          }

          .header-actions {
            width: 100%;
          }

          .btn {
            flex: 1;
            text-align: center;
          }

          .services-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </PortalLayout>
  );
}

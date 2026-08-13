import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/va/services
 * List all VA API services with their status and requirements
 */
export async function GET() {
  try {
    // TODO: Replace with actual database query
    // const { PrismaClient } = await import('@prisma/client');
    // const prisma = new PrismaClient();
    // const services = await prisma.query('SELECT * FROM va_api_service ORDER BY service_name');

    // Mock data for now - matches the migration seed data
    const services = [
      {
        id: '1',
        service_name: 'Address Validation API',
        service_slug: 'address-validation',
        description: 'Validate and standardize veteran addresses',
        base_url: 'https://sandbox-api.va.gov/services/address_validation',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'vU4',
        environment: 'sandbox',
        sandbox_access_granted_at: new Date().toISOString(),
      },
      {
        id: '2',
        service_name: 'Benefits Intake API',
        service_slug: 'benefits-intake',
        description: 'Submit benefit claims via digital upload',
        base_url: 'https://sandbox-api.va.gov/services/benefits_intake',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'wBU',
        environment: 'sandbox',
      },
      {
        id: '3',
        service_name: 'VA Forms API',
        service_slug: 'va-forms',
        description: 'Access VA forms and metadata',
        base_url: 'https://sandbox-api.va.gov/services/va_forms',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'VYR',
        environment: 'sandbox',
      },
      {
        id: '4',
        service_name: 'Veteran Confirmation API',
        service_slug: 'veteran-confirmation',
        description: 'Confirm veteran status',
        base_url: 'https://sandbox-api.va.gov/services/veteran_confirmation',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        api_key_last_four: 'VYq',
        environment: 'sandbox',
      },
      {
        id: '5',
        service_name: 'Benefits Claims API',
        service_slug: 'benefits-claims',
        description: 'Submit and track VA benefit claims',
        base_url: 'https://sandbox-api.va.gov/services/claims',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '6',
        service_name: 'Appeals Status API',
        service_slug: 'appeals-status',
        description: 'Check status of VA appeals',
        base_url: 'https://sandbox-api.va.gov/services/appeals',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '7',
        service_name: 'Clinical Health API (FHIR)',
        service_slug: 'clinical-health-fhir',
        description: 'Access clinical health records via FHIR',
        base_url: 'https://sandbox-api.va.gov/services/fhir',
        status: 'active',
        requires_ial2: true,
        requires_oauth: true,
        environment: 'sandbox',
      },
      {
        id: '8',
        service_name: 'VA Facilities API',
        service_slug: 'va-facilities',
        description: 'Find VA facilities and services',
        base_url: 'https://sandbox-api.va.gov/services/va_facilities',
        status: 'active',
        requires_ial2: false,
        requires_oauth: false,
        environment: 'sandbox',
      },
      {
        id: '9',
        service_name: 'Veteran Service History API',
        service_slug: 'veteran-service-history',
        description: 'Military service history and eligibility',
        base_url: 'https://sandbox-api.va.gov/services/veteran-verification',
        status: 'active',
        requires_ial2: true,
        requires_oauth: false,
        environment: 'sandbox',
      },
    ];

    return NextResponse.json({
      ok: true,
      services,
      count: services.length,
    });
  } catch (error) {
    console.error('Failed to fetch VA services:', error);
    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to fetch VA services',
        hint: 'Run database migration: 004_va_api_services.sql',
      },
      { status: 500 }
    );
  }
}

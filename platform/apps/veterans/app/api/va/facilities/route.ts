import { NextResponse } from 'next/server';
import { VAApiKeyClient } from '@/lib/va-api';
import { decodeSession, SESSION_COOKIE } from '@/infra/session';
import { getVaApiKey, vaApiBaseUrl } from '@/infra/va-keys';

export const dynamic = 'force-dynamic';

const DEMO_FACILITIES = [
  {
    id: 'vha_674',
    attributes: {
      name: 'Austin VA Clinic',
      facility_type: 'va_health_facility',
      lat: 30.2672,
      long: -97.7431,
      address: { physical: { city: 'Austin', state: 'TX' } },
    },
  },
  {
    id: 'vha_580',
    attributes: {
      name: 'Michael E. DeBakey VA Medical Center',
      facility_type: 'va_health_facility',
      lat: 29.7604,
      long: -95.3698,
      address: { physical: { city: 'Houston', state: 'TX' } },
    },
  },
];

/**
 * VA Facilities nearby search (API key).
 * GET /api/va/facilities?lat=30.27&long=-97.74&type=health
 */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const lat = url.searchParams.get('lat') ?? '30.2672';
  const long = url.searchParams.get('long') ?? '-97.7431';
  const type = url.searchParams.get('type') ?? 'health';
  const apiKey = getVaApiKey('va-facilities');

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      source: 'demo',
      hint: 'Set VA_API_KEY_VA_FACILITIES in .env.local for live sandbox facilities.',
      data: DEMO_FACILITIES,
      query: { lat, long, type },
    });
  }

  try {
    const client = new VAApiKeyClient({ baseUrl: vaApiBaseUrl(), apiKey });
    const path =
      `/services/va_facilities/v1/nearby?lat=${encodeURIComponent(lat)}` +
      `&lng=${encodeURIComponent(long)}&type=${encodeURIComponent(type)}`;
    const result = await client.get<{ data?: unknown[] }>(path, session.person_id);
    return NextResponse.json({
      ok: true,
      source: 'va_sandbox',
      data: result?.data ?? result,
      query: { lat, long, type },
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        hint: 'Check VA_API_KEY_VA_FACILITIES. Nearby endpoint may require bbox params in some sandbox versions.',
      },
      { status: 502 }
    );
  }
}

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}

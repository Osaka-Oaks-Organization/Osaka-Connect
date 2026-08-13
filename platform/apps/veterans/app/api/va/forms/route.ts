import { NextResponse } from 'next/server';
import { VAApiKeyClient } from '@/lib/va-api';
import { decodeSession, SESSION_COOKIE } from '@/infra/session';
import { getVaApiKey, vaApiBaseUrl } from '@/infra/va-keys';

export const dynamic = 'force-dynamic';

const DEMO_FORMS = [
  {
    id: '21-526EZ',
    attributes: {
      form_name: '21-526EZ',
      title: 'Disability Compensation',
      url: 'https://www.va.gov/find-forms/about-form-21-526ez/',
    },
  },
  {
    id: '10-10EZ',
    attributes: {
      form_name: '10-10EZ',
      title: 'Health Benefits Application',
      url: 'https://www.va.gov/find-forms/about-form-10-10ez/',
    },
  },
  {
    id: '22-1990',
    attributes: {
      form_name: '22-1990',
      title: 'Education Benefits',
      url: 'https://www.va.gov/find-forms/about-form-22-1990/',
    },
  },
];

/**
 * VA Forms search (API key). Falls back to curated demo list when key unset.
 * GET /api/va/forms?q=526
 */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const q = new URL(req.url).searchParams.get('q')?.trim() ?? '';
  const apiKey = getVaApiKey('va-forms');

  if (!apiKey) {
    const filtered = q
      ? DEMO_FORMS.filter(
          (f) =>
            f.id.toLowerCase().includes(q.toLowerCase()) ||
            f.attributes.title.toLowerCase().includes(q.toLowerCase())
        )
      : DEMO_FORMS;
    return NextResponse.json({
      ok: true,
      source: 'demo',
      hint: 'Set VA_API_KEY_VA_FORMS in .env.local for live sandbox forms.',
      data: filtered,
    });
  }

  try {
    const client = new VAApiKeyClient({ baseUrl: vaApiBaseUrl(), apiKey });
    const path = q
      ? `/services/va_forms/v0/forms?query=${encodeURIComponent(q)}`
      : '/services/va_forms/v0/forms';
    const result = await client.get<{ data?: unknown[] }>(path, session.person_id);
    return NextResponse.json({
      ok: true,
      source: 'va_sandbox',
      data: result?.data ?? result,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        hint: 'Check VA_API_KEY_VA_FORMS and sandbox-api.va.gov availability.',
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

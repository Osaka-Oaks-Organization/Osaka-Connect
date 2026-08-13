import type { NormalizedTrackingEvent, NormalizedTrackingResult } from '@/domain/shipping/types';
import { getCachedToken, setCachedToken } from './cache';
import { normalizeStatusText } from './detect';

function upsHost() {
  return process.env.UPS_API_HOST?.replace(/\/$/, '') || 'https://wwwcie.ups.com';
}

export function upsConfigured() {
  return Boolean(process.env.UPS_CLIENT_ID && process.env.UPS_CLIENT_SECRET);
}

async function upsToken(): Promise<string> {
  const cached = getCachedToken('ups');
  if (cached) return cached;

  const id = process.env.UPS_CLIENT_ID!;
  const secret = process.env.UPS_CLIENT_SECRET!;
  const basic = Buffer.from(`${id}:${secret}`).toString('base64');
  const res = await fetch(`${upsHost()}/security/v1/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: string | number;
    response?: { errors?: Array<{ message?: string }> };
  };
  if (!res.ok || !json.access_token) {
    throw new Error(json.response?.errors?.[0]?.message ?? `UPS token HTTP ${res.status}`);
  }
  const expires =
    typeof json.expires_in === 'string'
      ? parseInt(json.expires_in, 10)
      : (json.expires_in ?? 14400);
  setCachedToken('ups', json.access_token, expires);
  return json.access_token;
}

export async function trackUps(trackingNumber: string): Promise<NormalizedTrackingResult> {
  const token = await upsToken();
  const url = `${upsHost()}/api/track/v1/details/${encodeURIComponent(trackingNumber)}?locale=en_US&returnSignature=false`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      transId: String(Date.now()),
      transactionSrc: process.env.UPS_TRANSACTION_SRC || 'VeteransConnect',
    },
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const resp = data.response as { errors?: Array<{ message?: string }> } | undefined;
    throw new Error(resp?.errors?.[0]?.message ?? `UPS track HTTP ${res.status}`);
  }

  const trackResponse = data.trackResponse as Record<string, unknown> | undefined;
  const shipment = ((trackResponse?.shipment as Array<Record<string, unknown>>) ?? [])[0] ?? {};
  const pkg = ((shipment.package as Array<Record<string, unknown>>) ?? [])[0] ?? {};
  const activity = (pkg.activity as Array<Record<string, unknown>>) ?? [];

  const events: NormalizedTrackingEvent[] = activity.map((a) => {
    const statusObj = a.status as Record<string, unknown> | undefined;
    const summary = String(statusObj?.description ?? statusObj?.type ?? 'Activity');
    const loc = a.location as Record<string, unknown> | undefined;
    const addr = loc?.address as Record<string, unknown> | undefined;
    const location = [addr?.city, addr?.stateProvince, addr?.postalCode].filter(Boolean).join(', ');
    const date = String(a.date ?? '');
    const time = String(a.time ?? '000000');
    let timestamp = new Date().toISOString();
    if (/^\d{8}$/.test(date)) {
      const iso = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}T${time.padStart(6, '0').slice(0, 2)}:${time.padStart(6, '0').slice(2, 4)}:${time.padStart(6, '0').slice(4, 6)}Z`;
      timestamp = new Date(iso).toISOString();
    }
    return {
      timestamp,
      status: normalizeStatusText(summary),
      statusSummary: summary,
      location: location || '—',
      rawEventCode: statusObj?.code != null ? String(statusObj.code) : undefined,
    };
  });

  const latest = events[events.length - 1];
  const statusSummary = latest?.statusSummary ?? 'Unknown';

  return {
    trackingNumber,
    carrier: 'ups',
    status: latest?.status ?? normalizeStatusText(statusSummary),
    statusSummary,
    events: events.sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    fetchedAt: new Date().toISOString(),
    source: 'live',
  };
}

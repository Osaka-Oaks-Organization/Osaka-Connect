import type { NormalizedTrackingEvent, NormalizedTrackingResult } from '@/domain/shipping/types';
import { getCachedToken, setCachedToken } from './cache';
import { normalizeStatusText } from './detect';

function fedexHost() {
  return process.env.FEDEX_API_HOST?.replace(/\/$/, '') || 'https://apis-sandbox.fedex.com';
}

export function fedexConfigured() {
  return Boolean(process.env.FEDEX_CLIENT_ID && process.env.FEDEX_CLIENT_SECRET);
}

async function fedexToken(): Promise<string> {
  const cached = getCachedToken('fedex');
  if (cached) return cached;

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.FEDEX_CLIENT_ID!,
    client_secret: process.env.FEDEX_CLIENT_SECRET!,
  });
  const res = await fetch(`${fedexHost()}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    errors?: Array<{ message?: string }>;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(json.errors?.[0]?.message ?? `FedEx token HTTP ${res.status}`);
  }
  setCachedToken('fedex', json.access_token, json.expires_in ?? 3600);
  return json.access_token;
}

export async function trackFedex(trackingNumber: string): Promise<NormalizedTrackingResult> {
  const token = await fedexToken();
  const res = await fetch(`${fedexHost()}/track/v1/trackingnumbers`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      includeDetailedScans: true,
      trackingInfo: [{ trackingNumberInfo: { trackingNumber } }],
    }),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const errs = data.errors as Array<{ message?: string }> | undefined;
    throw new Error(errs?.[0]?.message ?? `FedEx track HTTP ${res.status}`);
  }

  const output = data.output as Record<string, unknown> | undefined;
  const complete = (output?.completeTrackResults as Array<Record<string, unknown>>) ?? [];
  const first = complete[0];
  const trackResults = (first?.trackResults as Array<Record<string, unknown>>) ?? [];
  const tr = trackResults[0] ?? {};
  const latestStatus = tr.latestStatusDetail as Record<string, unknown> | undefined;
  const statusSummary = String(
    latestStatus?.description ?? latestStatus?.statusByLocale ?? 'Unknown'
  );

  const scanEvents = (tr.scanEvents as Array<Record<string, unknown>>) ?? [];
  const events: NormalizedTrackingEvent[] = scanEvents.map((e) => {
    const summary = String(e.eventDescription ?? e.eventType ?? 'Scan');
    const loc = e.scanLocation as Record<string, unknown> | undefined;
    const location = [loc?.city, loc?.stateOrProvinceCode, loc?.postalCode]
      .filter(Boolean)
      .join(', ');
    return {
      timestamp: String(e.date ?? e.timestamp ?? new Date().toISOString()),
      status: normalizeStatusText(summary),
      statusSummary: summary,
      location: location || '—',
      rawEventCode: e.eventType != null ? String(e.eventType) : undefined,
    };
  });

  return {
    trackingNumber,
    carrier: 'fedex',
    status: normalizeStatusText(statusSummary),
    statusSummary,
    events: events.sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    fetchedAt: new Date().toISOString(),
    source: 'live',
  };
}

import type { NormalizedTrackingEvent, NormalizedTrackingResult } from '@/domain/shipping/types';
import { getCachedToken, setCachedToken } from './cache';
import { normalizeStatusText } from './detect';

function uspsHost() {
  return process.env.USPS_API_HOST?.replace(/\/$/, '') || 'https://apis-tem.usps.com';
}

export function uspsConfigured() {
  return Boolean(process.env.USPS_CLIENT_ID && process.env.USPS_CLIENT_SECRET);
}

async function uspsToken(): Promise<string> {
  const cached = getCachedToken('usps');
  if (cached) return cached;

  const res = await fetch(`${uspsHost()}/oauth2/v3/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.USPS_CLIENT_ID,
      client_secret: process.env.USPS_CLIENT_SECRET,
      grant_type: 'client_credentials',
    }),
  });
  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description ?? json.error ?? `USPS token HTTP ${res.status}`);
  }
  setCachedToken('usps', json.access_token, json.expires_in ?? 28800);
  return json.access_token;
}

export async function trackUsps(trackingNumber: string): Promise<NormalizedTrackingResult> {
  const token = await uspsToken();
  const url = `${uspsHost()}/tracking/v3/tracking/${encodeURIComponent(trackingNumber)}?expand=DETAIL`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      (data.error_description as string) ||
        (data.error as string) ||
        `USPS track HTTP ${res.status}`
    );
  }

  const statusSummary =
    (data.statusSummary as string) ||
    (data.status as string) ||
    (data.statusCategory as string) ||
    'Unknown';
  const rawEvents = (data.trackingEvents as Array<Record<string, unknown>>) ?? [];
  const events: NormalizedTrackingEvent[] = rawEvents.map((e) => {
    const summary = String(e.eventType ?? e.eventDescription ?? e.status ?? 'Event');
    const city = [e.eventCity, e.eventState, e.eventZIP].filter(Boolean).join(', ');
    return {
      timestamp: String(e.eventTimestamp ?? e.timestamp ?? new Date().toISOString()),
      status: normalizeStatusText(summary),
      statusSummary: summary,
      location: city || '—',
      rawEventCode: e.eventCode != null ? String(e.eventCode) : undefined,
    };
  });

  return {
    trackingNumber,
    carrier: 'usps',
    status: normalizeStatusText(statusSummary),
    statusSummary,
    events: events.sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    fetchedAt: new Date().toISOString(),
    source: 'live',
  };
}

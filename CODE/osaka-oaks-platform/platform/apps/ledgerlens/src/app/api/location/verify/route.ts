import { NextResponse } from 'next/server';
import { requirePersonId } from '@/lib/plaid/session';
import { locationVerifyRequestSchema, verifyLocation } from '@/domain/location-verify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  const raw = (await req.json()) as Record<string, any>;
  const parsed = locationVerifyRequestSchema.safeParse({
    query: raw.query || [raw.name, raw.address].filter(Boolean).join(' '),
    merchantName: raw.merchantName || raw.name || undefined,
    city: raw.city,
    region: raw.region,
    postalCode: raw.postalCode,
    country: raw.country || 'UNKNOWN',
    storeNumber: raw.storeNumber,
    limit: raw.limit,
    deviceLocation: raw.deviceLocation
      ? {
          latitude: raw.deviceLocation.latitude,
          longitude: raw.deviceLocation.longitude,
          accuracyMeters: raw.deviceLocation.accuracyMeters ?? raw.deviceLocation.accuracy,
        }
      : undefined,
  });
  if (!parsed.success)
    return NextResponse.json(
      {
        ok: false,
        error: 'Valid merchant/address query required',
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  return NextResponse.json({
    ok: true,
    result: verifyLocation(parsed.data),
    privacy: 'Device coordinates are used for this response only and are not persisted.',
  });
}

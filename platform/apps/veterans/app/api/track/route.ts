import { NextResponse } from 'next/server';
import { z } from 'zod';
import { carrierConfigStatus, trackShipment } from '@/infra/carriers';

export const dynamic = 'force-dynamic';

const QuerySchema = z.object({
  tracking_number: z.string().min(8).max(40),
  carrier: z.enum(['usps', 'fedex', 'ups']).optional(),
});

/**
 * Public tracking BFF — carrier secrets never leave the server.
 * GET /api/track?tracking_number=…&carrier=usps
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    tracking_number: url.searchParams.get('tracking_number') ?? '',
    carrier: url.searchParams.get('carrier') || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'validation', hint: 'tracking_number required (8–40 chars)' },
      { status: 400 }
    );
  }

  try {
    const result = await trackShipment({
      trackingNumber: parsed.data.tracking_number,
      carrier: parsed.data.carrier,
    });
    return NextResponse.json({
      ok: true,
      shipment: result,
      carriers_configured: carrierConfigStatus(),
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 502 }
    );
  }
}

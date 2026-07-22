import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Stub — Veteran Confirmation (API key) via @platform/va-api. */
export async function GET() {
  if (!process.env.VA_API_KEY_VETERAN_CONFIRMATION) {
    return NextResponse.json(
      {
        ok: false,
        error: 'VA_API_KEY_VETERAN_CONFIRMATION unset (sandbox Track B).',
        docs: '/api/va sandbox helpers in api/va/sandbox.ts',
      },
      { status: 503 },
    );
  }
  return NextResponse.json({
    ok: true,
    stub: true,
    message: 'Key present — wire ConfirmationService next.',
  });
}

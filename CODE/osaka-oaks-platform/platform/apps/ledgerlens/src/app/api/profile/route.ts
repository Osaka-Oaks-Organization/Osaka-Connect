import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { getProfileClient } from '@/infra/profile';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PatchSchema = z.object({
  display_name: z.string().trim().min(1).max(80).nullable().optional(),
  given_name: z.string().trim().max(80).nullable().optional(),
  family_name: z.string().trim().max(80).nullable().optional(),
  locale: z.enum(['en', 'ja']).optional(),
  avatar_uri: z.string().url().nullable().optional(),
  timezone: z.string().trim().max(64).nullable().optional(),
  prefs: z.record(z.unknown()).optional(),
});

async function requirePersonId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function GET() {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    return NextResponse.json(await getProfileClient().getProfile(personId));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Profile fetch failed' },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = PatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid profile', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(
      await getProfileClient().patchProfile(personId, parsed.data),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Profile update failed' },
      { status: 502 },
    );
  }
}

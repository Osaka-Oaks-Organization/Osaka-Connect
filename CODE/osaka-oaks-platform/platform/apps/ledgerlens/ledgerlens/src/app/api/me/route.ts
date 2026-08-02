import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { sql } from '@/lib/db';

/**
 * GET /api/me - Returns current user's profile from database
 * Always reads fresh data from Neon so profile edits show immediately
 */
export async function GET() {
  const session = await auth();
  
  if (!session?.user?.personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [profile] = await sql<{
      display_name: string | null;
      avatar_uri: string | null;
      timezone: string | null;
      updated_at: string;
    }[]>`
      SELECT display_name, avatar_uri, timezone, updated_at
      FROM profile
      WHERE person_id = ${session.user.personId}
    `;

    return NextResponse.json({
      personId: session.user.personId,
      profile: profile ?? null,
    });
  } catch (error) {
    console.error('[/api/me] Database error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

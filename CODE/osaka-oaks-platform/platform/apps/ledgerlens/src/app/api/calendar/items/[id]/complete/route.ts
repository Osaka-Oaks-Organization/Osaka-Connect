import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { sql } from '@/lib/db';
import { mapCalendarRow } from '@/lib/calendar/map';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Toggle completed / pending for the session user's item. */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  const session = await auth();
  const personId = session?.user?.personId ?? session?.user?.id ?? null;
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await Promise.resolve(context.params);

  try {
    const [row] = await sql`
      UPDATE calendar_items SET
        status = CASE WHEN status = 'completed' THEN 'pending'::calendar_item_status ELSE 'completed'::calendar_item_status END,
        completed_at = CASE WHEN status = 'completed' THEN NULL ELSE NOW() END,
        updated_at = NOW()
      WHERE id = ${id} AND person_id = ${personId}
      RETURNING *
    `;
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ item: mapCalendarRow(row as Record<string, unknown>) });
  } catch (err) {
    console.error('[calendar complete]', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

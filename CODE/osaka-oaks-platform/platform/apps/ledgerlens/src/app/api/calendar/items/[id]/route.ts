import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { sql } from '@/lib/db';
import { mapCalendarRow } from '@/lib/calendar/map';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requirePersonId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.personId ?? session?.user?.id ?? null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await Promise.resolve(context.params);
  try {
    const [row] = await sql`
      SELECT * FROM calendar_items
      WHERE id = ${id} AND person_id = ${personId}
      LIMIT 1
    `;
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ item: mapCalendarRow(row as Record<string, unknown>) });
  } catch (err) {
    console.error('[calendar GET id]', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await Promise.resolve(context.params);

  try {
    const rows = await sql`
      DELETE FROM calendar_items
      WHERE id = ${id} AND person_id = ${personId}
      RETURNING id
    `;
    if (!rows.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[calendar DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}

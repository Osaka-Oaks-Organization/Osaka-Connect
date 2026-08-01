import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { sql } from '@/lib/db';
import type { CalendarItem } from '@/domain/calendar';
import { mapCalendarRow } from '@/lib/calendar/map';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requirePersonId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.personId ?? session?.user?.id ?? null;
}

/** GET ?from=&to= or ?start=&end= — range query scoped to session person. */
export async function GET(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from') ?? searchParams.get('start');
  const to = searchParams.get('to') ?? searchParams.get('end');

  try {
    const rows =
      from && to
        ? await sql`
          SELECT * FROM calendar_items
          WHERE person_id = ${personId}
            AND (
              (due_at IS NOT NULL AND due_at::date BETWEEN ${from}::date AND ${to}::date)
              OR (start_at IS NOT NULL AND start_at::date BETWEEN ${from}::date AND ${to}::date)
            )
          ORDER BY COALESCE(due_at, start_at) ASC
        `
        : await sql`
          SELECT * FROM calendar_items
          WHERE person_id = ${personId}
          ORDER BY COALESCE(due_at, start_at) ASC
          LIMIT 500
        `;
    return NextResponse.json({
      items: rows.map((r) => mapCalendarRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error('[calendar GET]', err);
    return NextResponse.json(
      { error: 'Calendar unavailable', items: [] },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<CalendarItem>;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: 'title required' }, { status: 400 });
    }
    const occursOn = body.occursOn ?? new Date().toISOString().slice(0, 10);
    const type = body.type ?? 'deadline';
    const dueAt =
      body.dueAt ?? (type === 'event' ? null : `${occursOn}T23:59:00.000Z`);
    const startAt =
      body.startAt ?? (type === 'event' ? `${occursOn}T09:00:00.000Z` : null);

    if (!dueAt && !startAt) {
      return NextResponse.json({ error: 'date required' }, { status: 400 });
    }

    const id = body.id && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null;
    const [row] = id
      ? await sql`
          INSERT INTO calendar_items (
            id, person_id, type, title, description, start_at, end_at, due_at,
            all_day, status, priority, location, meeting_url, source, source_id,
            tags, amount_cents, direction, recurrence_rule
          ) VALUES (
            ${id}::uuid,
            ${personId},
            ${type},
            ${body.title.trim()},
            ${body.description ?? null},
            ${startAt},
            ${body.endAt ?? null},
            ${dueAt},
            ${body.allDay ?? true},
            ${body.status ?? 'pending'},
            ${body.priority ?? 0},
            ${body.location ?? null},
            ${body.meetingUrl ?? null},
            ${body.source ?? 'manual'},
            ${body.sourceId ?? null},
            ${body.tags ?? []},
            ${body.amountCents ?? null},
            ${body.direction ?? null},
            ${body.recurrenceRule ?? null}
          )
          RETURNING *
        `
      : await sql`
          INSERT INTO calendar_items (
            person_id, type, title, description, start_at, end_at, due_at,
            all_day, status, priority, location, meeting_url, source, source_id,
            tags, amount_cents, direction, recurrence_rule
          ) VALUES (
            ${personId},
            ${type},
            ${body.title.trim()},
            ${body.description ?? null},
            ${startAt},
            ${body.endAt ?? null},
            ${dueAt},
            ${body.allDay ?? true},
            ${body.status ?? 'pending'},
            ${body.priority ?? 0},
            ${body.location ?? null},
            ${body.meetingUrl ?? null},
            ${body.source ?? 'manual'},
            ${body.sourceId ?? null},
            ${body.tags ?? []},
            ${body.amountCents ?? null},
            ${body.direction ?? null},
            ${body.recurrenceRule ?? null}
          )
          RETURNING *
        `;
    return NextResponse.json(
      { item: mapCalendarRow(row as Record<string, unknown>) },
      { status: 201 },
    );
  } catch (err) {
    console.error('[calendar POST]', err);
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<CalendarItem> & { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: 'id required' }, { status: 400 });
    }

    const [row] = await sql`
      UPDATE calendar_items SET
        type = COALESCE(${body.type ?? null}, type),
        title = COALESCE(${body.title ?? null}, title),
        description = CASE WHEN ${body.description !== undefined} THEN ${body.description ?? null} ELSE description END,
        start_at = CASE WHEN ${body.startAt !== undefined} THEN ${body.startAt ?? null} ELSE start_at END,
        end_at = CASE WHEN ${body.endAt !== undefined} THEN ${body.endAt ?? null} ELSE end_at END,
        due_at = CASE WHEN ${body.dueAt !== undefined} THEN ${body.dueAt ?? null} ELSE due_at END,
        all_day = COALESCE(${body.allDay ?? null}, all_day),
        status = COALESCE(${body.status ?? null}, status),
        priority = COALESCE(${body.priority ?? null}, priority),
        location = CASE WHEN ${body.location !== undefined} THEN ${body.location ?? null} ELSE location END,
        meeting_url = COALESCE(${body.meetingUrl ?? null}, meeting_url),
        recurrence_rule = COALESCE(${body.recurrenceRule ?? null}, recurrence_rule),
        tags = COALESCE(${body.tags ?? null}, tags),
        amount_cents = COALESCE(${body.amountCents ?? null}, amount_cents),
        direction = COALESCE(${body.direction ?? null}, direction),
        completed_at = CASE
          WHEN ${body.status ?? null} = 'completed' THEN NOW()
          WHEN ${body.status ?? null} IS NOT NULL AND ${body.status ?? null} <> 'completed' THEN NULL
          ELSE completed_at
        END,
        updated_at = NOW()
      WHERE id = ${body.id} AND person_id = ${personId}
      RETURNING *
    `;

    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ item: mapCalendarRow(row as Record<string, unknown>) });
  } catch (err) {
    console.error('[calendar PATCH]', err);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

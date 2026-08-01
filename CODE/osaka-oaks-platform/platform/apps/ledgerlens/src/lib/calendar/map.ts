import type { CalendarItem } from '@/domain/calendar';

export function mapCalendarRow(row: Record<string, unknown>): CalendarItem {
  const dueAt = (row.due_at as string | null) ?? null;
  const startAt = (row.start_at as string | null) ?? null;
  const occursOn = (dueAt ?? startAt ?? new Date().toISOString()).slice(0, 10);
  return {
    id: String(row.id),
    personId: String(row.person_id),
    type: row.type as CalendarItem['type'],
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    occursOn,
    startAt,
    endAt: (row.end_at as string | null) ?? null,
    dueAt,
    allDay: Boolean(row.all_day),
    status: row.status as CalendarItem['status'],
    priority: Number(row.priority ?? 0),
    location: (row.location as string | null) ?? null,
    meetingUrl: (row.meeting_url as string | null) ?? null,
    recurrenceRule: (row.recurrence_rule as string | null) ?? null,
    source: String(row.source ?? 'manual'),
    sourceId: (row.source_id as string | null) ?? null,
    tags: (row.tags as string[]) ?? [],
    amountCents: row.amount_cents == null ? null : Number(row.amount_cents),
    direction: (row.direction as CalendarItem['direction']) ?? null,
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

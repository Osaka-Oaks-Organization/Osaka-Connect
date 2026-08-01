export type CalendarItemType =
  | 'event'
  | 'task'
  | 'deadline'
  | 'reminder'
  | 'milestone';

export type CalendarItemStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type CalendarDirection = 'income' | 'expense' | 'debt';

export interface CalendarItem {
  id: string;
  personId?: string | null;
  type: CalendarItemType;
  title: string;
  description?: string | null;
  /** Civil date YYYY-MM-DD for all-day / due items */
  occursOn: string;
  startAt?: string | null;
  endAt?: string | null;
  dueAt?: string | null;
  allDay: boolean;
  status: CalendarItemStatus;
  priority: number;
  location?: string | null;
  meetingUrl?: string | null;
  recurrenceRule?: string | null;
  source: string;
  sourceId?: string | null;
  tags: string[];
  amountCents?: number | null;
  direction?: CalendarDirection | null;
  createdAt?: string;
  updatedAt?: string;
}

export const CALENDAR_TYPES: CalendarItemType[] = [
  'event',
  'task',
  'deadline',
  'reminder',
  'milestone',
];

export function typeLabel(type: CalendarItemType): string {
  switch (type) {
    case 'event':
      return 'Event';
    case 'task':
      return 'Task';
    case 'deadline':
      return 'Deadline';
    case 'reminder':
      return 'Reminder';
    case 'milestone':
      return 'Milestone';
  }
}

export function civilDate(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function monthMatrix(year: number, monthIndex: number): Array<Array<Date | null>> {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const startPad = first.getUTCDay(); // 0 Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(Date.UTC(year, monthIndex, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: Array<Array<Date | null>> = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

export function itemDateKey(item: CalendarItem): string {
  if (item.occursOn) return item.occursOn.slice(0, 10);
  if (item.dueAt) return item.dueAt.slice(0, 10);
  if (item.startAt) return item.startAt.slice(0, 10);
  return civilDate();
}

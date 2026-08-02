export type CalendarItemType =
  | 'event'
  | 'task'
  | 'deadline'
  | 'reminder'
  | 'milestone'
  | 'due_date';

export type CalendarItemStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface CalendarItem {
  id: string;
  userId: string;
  type: CalendarItemType;
  title: string;
  description?: string;
  startAt?: string;
  endAt?: string;
  dueAt?: string;
  allDay: boolean;
  status: CalendarItemStatus;
  priority: number;
  location?: string;
  meetingUrl?: string;
  source: string;
  sourceId?: string;
  recurrenceRule?: string;
  recurrenceEndAt?: string;
  parentItemId?: string;
  templateId?: string;
  amountCents?: number;
  direction?: 'income' | 'expense' | 'debt';
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CalendarTemplate {
  id: string;
  ownerUserId?: string;
  name: string;
  description?: string;
  category?: string;
  isSystemTemplate: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarTemplateItem {
  id: string;
  templateId: string;
  type: CalendarItemType;
  title: string;
  description?: string;
  startOffsetDays?: number;
  dueOffsetDays?: number;
  durationMinutes?: number;
  priority: number;
  recurrenceRule?: string;
  sortOrder: number;
  metadata: Record<string, any>;
}

export interface CalendarItemReminder {
  id: string;
  calendarItemId: string;
  remindAt: string;
  channel: 'in_app' | 'email' | 'push';
  status: 'pending' | 'sent' | 'failed' | 'cancelled';
  sentAt?: string;
  createdAt: string;
}

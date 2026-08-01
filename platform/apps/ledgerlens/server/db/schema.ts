import { 
  pgTable, 
  pgEnum, 
  uuid, 
  text, 
  timestamp, 
  boolean, 
  smallint, 
  jsonb, 
  integer,
  index,
  uniqueIndex,
  check
} from "drizzle-orm/pg-core";

export const calendarItemType = pgEnum("calendar_item_type", [
  "event",
  "task",
  "deadline",
  "reminder",
  "milestone",
  "due_date"
]);

export const calendarItemStatus = pgEnum("calendar_item_status", [
  "pending",
  "in_progress",
  "completed",
  "cancelled"
]);

export const calendarItems = pgTable(
  "calendar_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    
    userId: text("user_id").notNull(),
    
    type: calendarItemType("type").notNull().default("event"),
    
    title: text("title").notNull(),
    description: text("description"),
    
    startAt: timestamp("start_at", { withTimezone: true }),
    endAt: timestamp("end_at", { withTimezone: true }),
    dueAt: timestamp("due_at", { withTimezone: true }),
    
    allDay: boolean("all_day").notNull().default(false),
    
    status: calendarItemStatus("status").notNull().default("pending"),
    priority: smallint("priority").notNull().default(0),
    
    location: text("location"),
    meetingUrl: text("meeting_url"),
    
    source: text("source").notNull().default("manual"),
    sourceId: text("source_id"),
    
    recurrenceRule: text("recurrence_rule"),
    recurrenceEndAt: timestamp("recurrence_end_at", { withTimezone: true }),
    
    parentItemId: uuid("parent_item_id"),
    
    templateId: uuid("template_id"),
    
    amountCents: integer("amount_cents"),
    direction: text("direction"),
    
    metadata: jsonb("metadata").notNull().default({}),
    
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => ({
    userStartIdx: index("calendar_items_user_start_idx").on(table.userId, table.startAt),
    userDueIdx: index("calendar_items_user_due_idx").on(table.userId, table.dueAt),
    userStatusIdx: index("calendar_items_user_status_idx").on(table.userId, table.status),
    externalSourceIdx: uniqueIndex("calendar_items_external_source_idx")
      .on(table.userId, table.source, table.sourceId)
      .where(table.sourceId.isNotNull()),
  })
);

export const calendarTemplates = pgTable("calendar_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  
  ownerUserId: text("owner_user_id"),
  
  name: text("name").notNull(),
  description: text("description"),
  
  category: text("category"),
  isSystemTemplate: boolean("is_system_template").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const calendarTemplateItems = pgTable("calendar_template_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  
  templateId: uuid("template_id").notNull(),
  
  type: calendarItemType("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  
  startOffsetDays: integer("start_offset_days"),
  dueOffsetDays: integer("due_offset_days"),
  durationMinutes: integer("duration_minutes"),
  
  priority: smallint("priority").notNull().default(0),
  recurrenceRule: text("recurrence_rule"),
  
  sortOrder: integer("sort_order").notNull().default(0),
  metadata: jsonb("metadata").notNull().default({}),
});

export const calendarItemReminders = pgTable(
  "calendar_item_reminders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    
    calendarItemId: uuid("calendar_item_id").notNull(),
    
    remindAt: timestamp("remind_at", { withTimezone: true }).notNull(),
    
    channel: text("channel").notNull().default("in_app"),
    
    status: text("status").notNull().default("pending"),
    
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pendingIdx: index("reminders_pending_idx").on(table.remindAt, table.status),
  })
);

export type CalendarItem = typeof calendarItems.$inferSelect;
export type NewCalendarItem = typeof calendarItems.$inferInsert;
export type CalendarTemplate = typeof calendarTemplates.$inferSelect;
export type CalendarTemplateItem = typeof calendarTemplateItems.$inferSelect;
export type CalendarItemReminder = typeof calendarItemReminders.$inferSelect;

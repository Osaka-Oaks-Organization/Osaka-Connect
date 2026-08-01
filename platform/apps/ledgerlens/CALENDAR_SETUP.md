# Calendar System Setup Guide

## ✅ Critical Fix: Neon Database Client

The database client is now configured with **`neon-serverless` + WebSocket support** (NOT `neon-http`).

This prevents the `unable_to_create_user` / `No transactions support` error that breaks Okta OAuth sign-ups.

## Architecture

**Unified Calendar Model**: One `calendar_items` table handles:
- Events (meetings, appointments)
- Tasks (to-dos with completion tracking)
- Deadlines (important due dates)
- Reminders (notifications only)
- Milestones (project markers)
- Due Dates (financial bills, payments)

## Setup Steps

### 1. Install Dependencies (Already Done)

```bash
npm install @neondatabase/serverless drizzle-orm drizzle-kit ws zod date-fns rrule
```

### 2. Configure Environment

Add to `.env`:

```env
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
```

### 3. Generate and Run Migrations

```bash
# Generate SQL migrations from schema
npx drizzle-kit generate

# Apply migrations to Neon database
npx drizzle-kit migrate
```

This creates:
- `calendar_items` - Main unified table
- `calendar_templates` - Reusable schedule templates
- `calendar_template_items` - Template item definitions
- `calendar_item_reminders` - Notification scheduling

### 4. Seed System Templates (Optional)

```bash
node server/scripts/seed-templates.js
```

Pre-loads templates for:
- College Semester
- Job Application
- Monthly Budget Review

## API Endpoints

All routes require `x-user-id` header for user scoping:

```bash
# List calendar items (with optional date range)
GET /api/calendar/items?start=2026-08-01&end=2026-09-01

# Create item
POST /api/calendar/items
{
  "type": "task",
  "title": "Complete assignment",
  "dueAt": "2026-08-15T23:59:00Z",
  "priority": 2
}

# Get single item
GET /api/calendar/items/:id

# Update item
PATCH /api/calendar/items/:id

# Delete item
DELETE /api/calendar/items/:id

# Mark task complete
POST /api/calendar/items/:id/complete

# List templates
GET /api/calendar/templates

# Apply template
POST /api/calendar/templates/:templateId/apply
{
  "startDate": "2026-08-24",
  "options": {
    "skipWeekends": false
  }
}
```

## Item Types

### Event
Time-blocked calendar event with start/end times.

```json
{
  "type": "event",
  "title": "Team meeting",
  "startAt": "2026-08-15T14:00:00Z",
  "endAt": "2026-08-15T15:00:00Z",
  "location": "Conference Room A",
  "meetingUrl": "https://zoom.us/j/123"
}
```

### Task
Actionable item with completion tracking.

```json
{
  "type": "task",
  "title": "Review pull request",
  "dueAt": "2026-08-15T17:00:00Z",
  "priority": 1,
  "status": "in_progress"
}
```

### Deadline
Important due date (non-completable).

```json
{
  "type": "deadline",
  "title": "Project submission",
  "dueAt": "2026-08-30T23:59:00Z",
  "priority": 3
}
```

### Due Date (Financial)
Recurring payment or bill with amount tracking.

```json
{
  "type": "due_date",
  "title": "Credit card payment",
  "dueAt": "2026-08-15T00:00:00Z",
  "amountCents": 120000,
  "direction": "expense",
  "recurrenceRule": "FREQ=MONTHLY;BYMONTHDAY=15"
}
```

## Recurrence Rules

Use RFC 5545 RRULE format:

```
Weekly on Mondays:
FREQ=WEEKLY;BYDAY=MO

Biweekly:
FREQ=WEEKLY;INTERVAL=2

Monthly on 15th:
FREQ=MONTHLY;BYMONTHDAY=15

Last day of month:
FREQ=MONTHLY;BYMONTHDAY=-1

Quarterly:
FREQ=MONTHLY;INTERVAL=3
```

## UI Integration

### Mini Calendar Component

Already created at `src/components/MiniCalendar.tsx`.

Add to any page:

```tsx
import { MiniCalendar } from '../components/MiniCalendar';

<MiniCalendar />
```

### Full Calendar View (Recommended Next Step)

Install FullCalendar for advanced views:

```bash
npm install @fullcalendar/core @fullcalendar/react @fullcalendar/daygrid @fullcalendar/timegrid @fullcalendar/interaction
```

## Template System

### Create Custom Template

```typescript
await db.insert(calendarTemplates).values({
  name: "Sprint Planning",
  description: "2-week agile sprint",
  category: "work",
  isSystemTemplate: false,
});

// Add template items with day offsets
await db.insert(calendarTemplateItems).values([
  {
    templateId: template.id,
    type: "event",
    title: "Sprint kickoff",
    startOffsetDays: 0,
    durationMinutes: 60,
    sortOrder: 0,
  },
  {
    templateId: template.id,
    type: "task",
    title: "Complete user stories",
    dueOffsetDays: 10,
    priority: 2,
    sortOrder: 1,
  },
  {
    templateId: template.id,
    type: "event",
    title: "Sprint review",
    startOffsetDays: 14,
    durationMinutes: 90,
    sortOrder: 2,
  },
]);
```

### Apply Template

```bash
POST /api/calendar/templates/{{templateId}}/apply
{
  "startDate": "2026-08-05",
  "options": {
    "skipWeekends": true
  }
}
```

Creates all template items with dates calculated from start date.

## Security Model

**User Scoping**: All queries filtered by `userId` from headers.

```typescript
// ✅ Correct: Scoped by session user
await db.select()
  .from(calendarItems)
  .where(eq(calendarItems.userId, userId));

// ❌ Wrong: Trusting client-provided ID
await db.select()
  .from(calendarItems)
  .where(eq(calendarItems.userId, req.body.userId));
```

## Data Ownership

- `source: 'manual'` - User-created items
- `source: 'template'` - Generated from templates
- `source: 'pdf_parser'` - Extracted from financial documents
- `source: 'plaid'` - Imported from bank connections

The `sourceId` field prevents duplicates when re-importing.

## Next Steps

1. **Run migrations**: `npx drizzle-kit generate && npx drizzle-kit migrate`
2. **Test API**: Use the endpoints above with `x-user-id` header
3. **Add calendar to dashboard**: Import and render `<MiniCalendar />`
4. **Create templates**: Build templates for your use cases
5. **Add reminders**: Implement cron job for notifications

## Troubleshooting

### "No transactions support" Error

✅ **Fixed**: Using `neon-serverless` with WebSocket constructor.

### Calendar Items Not Showing

Check:
1. `DATABASE_URL` is set correctly
2. Migrations have run: `npx drizzle-kit migrate`
3. `x-user-id` header matches items in database
4. Date range query includes the dates you're looking for

### Template Apply Fails

Verify:
1. Template exists and `isActive = true`
2. `startDate` is valid ISO 8601 format
3. Template has at least one template item

## License-Clean Stack

All dependencies are MIT/BSD/Apache-2.0 licensed:

- ✅ `@neondatabase/serverless` - Apache-2.0
- ✅ `drizzle-orm` - Apache-2.0
- ✅ `date-fns` - MIT
- ✅ `rrule` - BSD-3-Clause
- ✅ `zod` - MIT

No AGPL/GPL contamination.

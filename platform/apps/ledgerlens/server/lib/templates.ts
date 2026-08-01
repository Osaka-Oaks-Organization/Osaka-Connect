import { addDays, parseISO } from "date-fns";
import { db } from "../db/index.js";
import { calendarItems, calendarTemplates, calendarTemplateItems } from "../db/schema.js";
import { eq } from "drizzle-orm";

export interface ApplyTemplateInput {
  templateId: string;
  startDate: string;
  userId: string;
  options?: {
    includeReminders?: boolean;
    skipWeekends?: boolean;
  };
}

export async function applyTemplate(input: ApplyTemplateInput) {
  const { templateId, startDate, userId, options = {} } = input;
  
  const [template] = await db
    .select()
    .from(calendarTemplates)
    .where(eq(calendarTemplates.id, templateId));
  
  if (!template || !template.isActive) {
    throw new Error("Template not found or inactive");
  }
  
  const templateItems = await db
    .select()
    .from(calendarTemplateItems)
    .where(eq(calendarTemplateItems.templateId, templateId))
    .orderBy(calendarTemplateItems.sortOrder);
  
  const baseDate = parseISO(startDate);
  const items = [];
  
  for (const item of templateItems) {
    const startAt = item.startOffsetDays !== null 
      ? addDays(baseDate, item.startOffsetDays) 
      : null;
    
    const dueAt = item.dueOffsetDays !== null 
      ? addDays(baseDate, item.dueOffsetDays) 
      : null;
    
    const endAt = startAt && item.durationMinutes 
      ? new Date(startAt.getTime() + item.durationMinutes * 60000) 
      : null;
    
    if (options.skipWeekends && startAt) {
      const day = startAt.getDay();
      if (day === 0 || day === 6) continue;
    }
    
    items.push({
      userId,
      type: item.type,
      title: item.title,
      description: item.description,
      startAt,
      endAt,
      dueAt,
      priority: item.priority,
      recurrenceRule: item.recurrenceRule,
      source: "template",
      sourceId: `${templateId}:${item.id}`,
      templateId,
      metadata: item.metadata,
    });
  }
  
  await db.transaction(async (tx) => {
    await tx.insert(calendarItems).values(items);
  });
  
  return { created: items.length, items };
}

export const SYSTEM_TEMPLATES = [
  {
    name: "College Semester",
    description: "Full semester schedule with milestones",
    category: "education",
    items: [
      { title: "Semester begins", startOffsetDays: 0, type: "milestone" as const },
      { title: "Review syllabi", dueOffsetDays: 1, type: "task" as const },
      { title: "Enter assignment due dates", dueOffsetDays: 1, type: "task" as const },
      { title: "Confirm financial aid", dueOffsetDays: 7, type: "task" as const },
      { title: "Meet academic advisor", startOffsetDays: 14, durationMinutes: 30, type: "event" as const },
      { title: "First grade check", dueOffsetDays: 30, type: "reminder" as const },
      { title: "Registration planning", startOffsetDays: 60, type: "task" as const },
      { title: "Final exam prep", startOffsetDays: 90, type: "milestone" as const },
    ],
  },
  {
    name: "Job Application",
    description: "Complete job application workflow",
    category: "career",
    items: [
      { title: "Research company", dueOffsetDays: 0, type: "task" as const },
      { title: "Tailor resume", dueOffsetDays: 1, type: "task" as const },
      { title: "Write cover letter", dueOffsetDays: 2, type: "task" as const },
      { title: "Submit application", dueOffsetDays: 3, type: "deadline" as const },
      { title: "Follow up", startOffsetDays: 10, type: "reminder" as const },
    ],
  },
  {
    name: "Monthly Budget Review",
    description: "Monthly financial review schedule",
    category: "finance",
    items: [
      { title: "Review last month spending", dueOffsetDays: 0, type: "task" as const },
      { title: "Update budget categories", dueOffsetDays: 1, type: "task" as const },
      { title: "Check savings goal", dueOffsetDays: 1, type: "task" as const },
      { title: "Plan next month budget", dueOffsetDays: 2, type: "task" as const },
    ],
  },
];

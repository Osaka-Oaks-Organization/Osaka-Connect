import express from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { calendarItems, calendarTemplates } from "../db/schema.js";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { applyTemplate } from "../lib/templates.js";

const router = express.Router();

const createItemSchema = z.object({
  type: z.enum(["event", "task", "deadline", "reminder", "milestone", "due_date"]),
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  dueAt: z.string().datetime().optional(),
  allDay: z.boolean().default(false),
  priority: z.number().int().min(0).max(3).default(0),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional(),
  recurrenceRule: z.string().optional(),
  amountCents: z.number().int().optional(),
  direction: z.enum(["income", "expense", "debt"]).optional(),
});

router.get("/items", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const { start, end } = req.query;
    
    let query = db
      .select()
      .from(calendarItems)
      .where(eq(calendarItems.userId, userId));
    
    if (start && end) {
      query = query.where(
        and(
          gte(calendarItems.startAt, new Date(start as string)),
          lte(calendarItems.startAt, new Date(end as string))
        )
      );
    }
    
    const items = await query.orderBy(desc(calendarItems.startAt));
    
    return res.json({ items });
  } catch (error) {
    console.error("[calendar] GET /items error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const parsed = createItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    
    const [item] = await db
      .insert(calendarItems)
      .values({
        ...parsed.data,
        userId,
        startAt: parsed.data.startAt ? new Date(parsed.data.startAt) : null,
        endAt: parsed.data.endAt ? new Date(parsed.data.endAt) : null,
        dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      })
      .returning();
    
    return res.status(201).json({ item });
  } catch (error) {
    console.error("[calendar] POST /items error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items/:id", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const [item] = await db
      .select()
      .from(calendarItems)
      .where(
        and(
          eq(calendarItems.id, req.params.id),
          eq(calendarItems.userId, userId)
        )
      );
    
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    return res.json({ item });
  } catch (error) {
    console.error("[calendar] GET /items/:id error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/items/:id", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const updates = req.body;
    
    if (updates.startAt) updates.startAt = new Date(updates.startAt);
    if (updates.endAt) updates.endAt = new Date(updates.endAt);
    if (updates.dueAt) updates.dueAt = new Date(updates.dueAt);
    
    const [item] = await db
      .update(calendarItems)
      .set({ ...updates, updatedAt: new Date() })
      .where(
        and(
          eq(calendarItems.id, req.params.id),
          eq(calendarItems.userId, userId)
        )
      )
      .returning();
    
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    return res.json({ item });
  } catch (error) {
    console.error("[calendar] PATCH /items/:id error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/items/:id", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const [item] = await db
      .delete(calendarItems)
      .where(
        and(
          eq(calendarItems.id, req.params.id),
          eq(calendarItems.userId, userId)
        )
      )
      .returning();
    
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    return res.json({ success: true });
  } catch (error) {
    console.error("[calendar] DELETE /items/:id error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items/:id/complete", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const [item] = await db
      .update(calendarItems)
      .set({
        status: "completed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(calendarItems.id, req.params.id),
          eq(calendarItems.userId, userId)
        )
      )
      .returning();
    
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    return res.json({ item });
  } catch (error) {
    console.error("[calendar] POST /items/:id/complete error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/templates", async (req, res) => {
  try {
    const templates = await db
      .select()
      .from(calendarTemplates)
      .where(eq(calendarTemplates.isActive, true));
    
    return res.json({ templates });
  } catch (error) {
    console.error("[calendar] GET /templates error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/templates/:templateId/apply", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const { startDate, options } = req.body;
    
    if (!startDate) {
      return res.status(400).json({ error: "startDate is required" });
    }
    
    const result = await applyTemplate({
      templateId: req.params.templateId,
      startDate,
      userId,
      options,
    });
    
    return res.json(result);
  } catch (error) {
    console.error("[calendar] POST /templates/:id/apply error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

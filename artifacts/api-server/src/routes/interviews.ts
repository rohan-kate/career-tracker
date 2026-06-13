import { Router, type IRouter } from "express";
import { eq, gte } from "drizzle-orm";
import { db, interviewsTable, applicationsTable } from "@workspace/db";
import {
  ListInterviewsQueryParams,
  CreateInterviewBody,
  GetInterviewParams,
  UpdateInterviewParams,
  UpdateInterviewBody,
  DeleteInterviewParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/interviews", async (req, res): Promise<void> => {
  const query = ListInterviewsQueryParams.safeParse(req.query);

  let interviews = await db.select().from(interviewsTable).orderBy(interviewsTable.scheduledAt);

  if (query.success && query.data.applicationId) {
    interviews = interviews.filter((i) => i.applicationId === query.data.applicationId);
  }

  if (query.success && query.data.upcoming) {
    const now = new Date();
    interviews = interviews.filter((i) => new Date(i.scheduledAt) >= now);
  }

  // Enrich with company/role from applications
  const appIds = [...new Set(interviews.map((i) => i.applicationId))];
  const apps = appIds.length > 0
    ? await db.select().from(applicationsTable).where(eq(applicationsTable.id, appIds[0]))
    : [];
  const appMap = new Map(apps.map((a) => [a.id, a]));

  // Return all interviews - let client handle enrichment from its app state
  res.json(interviews.map((i) => ({
    ...i,
    company: appMap.get(i.applicationId)?.company ?? null,
    role: appMap.get(i.applicationId)?.role ?? null,
  })));
});

router.post("/interviews", async (req, res): Promise<void> => {
  const parsed = CreateInterviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [interview] = await db
    .insert(interviewsTable)
    .values({ ...parsed.data, scheduledAt: new Date(parsed.data.scheduledAt) })
    .returning();
  res.status(201).json({ ...interview, company: null, role: null });
});

router.get("/interviews/:id", async (req, res): Promise<void> => {
  const params = GetInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [interview] = await db.select().from(interviewsTable).where(eq(interviewsTable.id, params.data.id));
  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, interview.applicationId));
  res.json({ ...interview, company: app?.company ?? null, role: app?.role ?? null });
});

router.patch("/interviews/:id", async (req, res): Promise<void> => {
  const params = UpdateInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateInterviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  if (parsed.data.scheduledAt) {
    updateData.scheduledAt = new Date(parsed.data.scheduledAt);
  }
  const [interview] = await db
    .update(interviewsTable)
    .set(updateData)
    .where(eq(interviewsTable.id, params.data.id))
    .returning();
  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  res.json({ ...interview, company: null, role: null });
});

router.delete("/interviews/:id", async (req, res): Promise<void> => {
  const params = DeleteInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [interview] = await db.delete(interviewsTable).where(eq(interviewsTable.id, params.data.id)).returning();
  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;

import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, certificationsTable } from "@workspace/db";
import {
  CreateCertificationBody,
  UpdateCertificationParams,
  UpdateCertificationBody,
  DeleteCertificationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/certifications", async (_req, res): Promise<void> => {
  const certs = await db.select().from(certificationsTable).orderBy(certificationsTable.name);
  res.json(certs);
});

router.post("/certifications", async (req, res): Promise<void> => {
  const parsed = CreateCertificationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [cert] = await db.insert(certificationsTable).values(parsed.data).returning();
  res.status(201).json(cert);
});

router.patch("/certifications/:id", async (req, res): Promise<void> => {
  const params = UpdateCertificationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCertificationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [cert] = await db
    .update(certificationsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(certificationsTable.id, params.data.id))
    .returning();
  if (!cert) {
    res.status(404).json({ error: "Certification not found" });
    return;
  }
  res.json(cert);
});

router.delete("/certifications/:id", async (req, res): Promise<void> => {
  const params = DeleteCertificationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [cert] = await db.delete(certificationsTable).where(eq(certificationsTable.id, params.data.id)).returning();
  if (!cert) {
    res.status(404).json({ error: "Certification not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;

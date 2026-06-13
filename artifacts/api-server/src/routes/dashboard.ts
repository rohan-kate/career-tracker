import { Router, type IRouter } from "express";
import { db, applicationsTable, interviewsTable, skillsTable, goalsTable, tasksTable, notesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const now = new Date();

  const [applications, interviews, skills, goals, tasks] = await Promise.all([
    db.select().from(applicationsTable),
    db.select().from(interviewsTable),
    db.select().from(skillsTable),
    db.select().from(goalsTable),
    db.select().from(tasksTable),
  ]);

  const totalApplications = applications.length;
  const activeApplications = applications.filter((a) =>
    ["Applied", "Screening", "Interview", "Offer"].includes(a.status)
  ).length;
  const interviewsScheduled = interviews.filter(
    (i) => i.status === "Scheduled" && new Date(i.scheduledAt) >= now
  ).length;
  const offersReceived = applications.filter((a) => a.status === "Offer").length;
  const skillsCount = skills.length;
  const completedGoals = goals.filter((g) => g.status === "Completed").length;
  const totalGoals = goals.length;
  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const tasksToday = todayTasks.length;
  const tasksCompletedToday = todayTasks.filter((t) => t.completed).length;

  const responded = applications.filter((a) =>
    ["Screening", "Interview", "Offer", "Rejected"].includes(a.status)
  ).length;
  const responseRate = totalApplications > 0 ? Math.round((responded / totalApplications) * 100) : 0;

  res.json({
    totalApplications,
    activeApplications,
    interviewsScheduled,
    offersReceived,
    skillsCount,
    goalsCompleted: completedGoals,
    totalGoals,
    tasksToday,
    tasksCompletedToday,
    responseRate,
  });
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const [applications, interviews, notes] = await Promise.all([
    db.select().from(applicationsTable).orderBy(applicationsTable.createdAt),
    db.select().from(interviewsTable).orderBy(interviewsTable.createdAt),
    db.select().from(notesTable).orderBy(notesTable.createdAt),
  ]);

  const activity = [
    ...applications.slice(-5).map((a) => ({
      id: `app-${a.id}`,
      type: "application",
      title: `Applied to ${a.company}`,
      description: `${a.role} — ${a.status}`,
      timestamp: a.createdAt.toISOString(),
    })),
    ...interviews.slice(-5).map((i) => ({
      id: `int-${i.id}`,
      type: "interview",
      title: `Interview scheduled`,
      description: `${i.type} interview on ${new Date(i.scheduledAt).toLocaleDateString()}`,
      timestamp: i.createdAt.toISOString(),
    })),
    ...notes.slice(-3).map((n) => ({
      id: `note-${n.id}`,
      type: "note",
      title: `Note added`,
      description: n.title,
      timestamp: n.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  res.json(activity);
});

router.get("/dashboard/application-pipeline", async (_req, res): Promise<void> => {
  const applications = await db.select().from(applicationsTable);

  const statusCounts: Record<string, number> = {};
  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1;
  }

  const statuses = ["Applied", "Screening", "Interview", "Offer", "Rejected", "Withdrawn"];
  const pipeline = statuses.map((s) => ({ status: s, count: statusCounts[s] ?? 0 }));

  res.json(pipeline);
});

router.get("/dashboard/upcoming", async (_req, res): Promise<void> => {
  const now = new Date();
  const interviews = await db.select().from(interviewsTable);
  const upcoming = interviews
    .filter((i) => new Date(i.scheduledAt) >= now && i.status === "Scheduled")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 5);

  // Enrich with application info
  const appMap = new Map<number, { company: string; role: string }>();
  for (const i of upcoming) {
    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, i.applicationId));
    if (app) appMap.set(i.applicationId, { company: app.company, role: app.role });
  }

  res.json(upcoming.map((i) => ({
    ...i,
    company: appMap.get(i.applicationId)?.company ?? null,
    role: appMap.get(i.applicationId)?.role ?? null,
  })));
});

export default router;

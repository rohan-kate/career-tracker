import { Router, type IRouter } from "express";
import healthRouter from "./health";
import applicationsRouter from "./applications";
import interviewsRouter from "./interviews";
import skillsRouter from "./skills";
import certificationsRouter from "./certifications";
import goalsRouter from "./goals";
import resumesRouter from "./resumes";
import notesRouter from "./notes";
import tasksRouter from "./tasks";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(applicationsRouter);
router.use(interviewsRouter);
router.use(skillsRouter);
router.use(certificationsRouter);
router.use(goalsRouter);
router.use(resumesRouter);
router.use(notesRouter);
router.use(tasksRouter);
router.use(dashboardRouter);

export default router;

import { Router } from "express";
import authRoutes from "./auth.routes";
import companyRoutes from "./company.routes";
import applicationRoutes from "./application.routes";
import interviewRoutes from "./interview.routes";
import contactRoutes from "./contact.routes";
import noteRoutes from "./note.routes";
import taskRoutes from "./task.routes";
import reminderRoutes from "./reminder.routes";
import activityRoutes from "./activity.routes";
import analyticsRoutes from "./analytics.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/companies", companyRoutes);
router.use("/applications", applicationRoutes);
router.use("/interviews", interviewRoutes);
router.use("/contacts", contactRoutes);
router.use("/notes", noteRoutes);
router.use("/tasks", taskRoutes);
router.use("/reminders", reminderRoutes);
router.use("/activity", activityRoutes);
router.use("/analytics", analyticsRoutes);

export default router;

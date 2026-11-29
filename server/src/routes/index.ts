import { Router } from "express";
import scholarRoutes from "./scholar.routes.js";
import { partnerRequestRouter, partnerRouter } from "./partner.routes.js";
import groupRoutes from "./group.routes.js";
import sessionRoutes from "./session.routes.js";
import resourceRoutes from "./resource.routes.js";
import notificationRoutes from "./notification.routes.js";
import reportRoutes from "./report.routes.js";
import adminRoutes from "./admin.routes.js";
import uploadRoutes from "./upload.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import contactRoutes from "./contact.routes.js";

const router = Router();

router.use("/scholars", scholarRoutes);
router.use("/partner-requests", partnerRequestRouter);
router.use("/partners", partnerRouter);
router.use("/study-groups", groupRoutes);
router.use("/study-sessions", sessionRoutes);
router.use("/resources", resourceRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reports", reportRoutes);
router.use("/admin", adminRoutes);
router.use("/uploads", uploadRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/contact", contactRoutes);

export default router;

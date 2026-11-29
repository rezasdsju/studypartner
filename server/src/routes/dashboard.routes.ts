import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { scholarDashboardController } from "../controllers/dashboard.controller.js";

const router = Router();
router.get("/scholar", requireAuth, scholarDashboardController);

export default router;

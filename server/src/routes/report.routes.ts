import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createReportController,
  listMyReportsController,
  updateReportController,
} from "../controllers/report.controller.js";
import {
  createReportSchema,
  listReportsQuerySchema,
  reportIdParamSchema,
  updateReportSchema,
} from "../validations/report.js";

const router = Router();
router.use(requireAuth);

router.post("/", validate({ body: createReportSchema }), createReportController);
router.get("/", validate({ query: listReportsQuerySchema }), listMyReportsController);
router.patch(
  "/:id",
  requireAdmin,
  validate({ params: reportIdParamSchema, body: updateReportSchema }),
  updateReportController,
);

export default router;

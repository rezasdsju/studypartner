import { Router } from "express";
import { z } from "zod";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  activitiesController,
  deleteGroupController,
  deleteResourceController,
  deleteSessionController,
  deleteUserController,
  getGroupController,
  getUserController,
  listGroupsController,
  listReportsController,
  listResourcesController,
  listSessionsController,
  listUsersController,
  overviewController,
  settingsController,
  updateReportController,
  updateUserStatusController,
} from "../controllers/admin.controller.js";
import {
  adminGroupsQuerySchema,
  adminReportsQuerySchema,
  adminResourcesQuerySchema,
  adminSessionsQuerySchema,
  adminUsersQuerySchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from "../validations/admin.js";
import { reportIdParamSchema, updateReportSchema } from "../validations/report.js";
import { resourceIdParamSchema } from "../validations/resource.js";
import { sessionIdParamSchema } from "../validations/session.js";

const router = Router();
router.use(requireAdmin);

router.get("/overview", overviewController);
router.get("/settings", settingsController);
router.get("/activities", activitiesController);

router.get("/users", validate({ query: adminUsersQuerySchema }), listUsersController);
router.get("/users/:id", validate({ params: userIdParamSchema }), getUserController);
router.patch(
  "/users/:id/status",
  validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
  updateUserStatusController,
);
router.delete(
  "/users/:id",
  validate({
    params: userIdParamSchema,
    query: z.object({ confirm: z.enum(["true", "false"]).optional() }),
  }),
  deleteUserController,
);

router.get("/groups", validate({ query: adminGroupsQuerySchema }), listGroupsController);
router.get("/groups/:id", validate({ params: userIdParamSchema }), getGroupController);
router.delete("/groups/:id", validate({ params: userIdParamSchema }), deleteGroupController);

router.get("/sessions", validate({ query: adminSessionsQuerySchema }), listSessionsController);
router.delete(
  "/sessions/:id",
  validate({ params: sessionIdParamSchema }),
  deleteSessionController,
);

router.get("/resources", validate({ query: adminResourcesQuerySchema }), listResourcesController);
router.delete(
  "/resources/:id",
  validate({ params: resourceIdParamSchema }),
  deleteResourceController,
);

router.get("/reports", validate({ query: adminReportsQuerySchema }), listReportsController);
router.patch(
  "/reports/:id",
  validate({ params: reportIdParamSchema, body: updateReportSchema }),
  updateReportController,
);

export default router;

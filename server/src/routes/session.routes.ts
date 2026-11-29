import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createSessionController,
  deleteSessionController,
  getSessionController,
  listSessionsController,
  respondInvitationController,
  updateSessionController,
} from "../controllers/session.controller.js";
import {
  createSessionSchema,
  invitationParamSchema,
  listSessionsQuerySchema,
  respondInvitationSchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from "../validations/session.js";

const router = Router();
router.use(requireAuth);

router.get("/", validate({ query: listSessionsQuerySchema }), listSessionsController);
router.post("/", validate({ body: createSessionSchema }), createSessionController);
router.get("/:id", validate({ params: sessionIdParamSchema }), getSessionController);
router.patch(
  "/:id",
  validate({ params: sessionIdParamSchema, body: updateSessionSchema }),
  updateSessionController,
);
router.delete(
  "/:id",
  validate({ params: sessionIdParamSchema }),
  deleteSessionController,
);
router.patch(
  "/:id/invitations/:invitationId",
  validate({ params: invitationParamSchema, body: respondInvitationSchema }),
  respondInvitationController,
);

export default router;

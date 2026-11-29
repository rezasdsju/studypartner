import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createGroupController,
  deleteGroupController,
  getGroupController,
  joinGroupController,
  leaveGroupController,
  listGroupsController,
  listJoinRequestsController,
  removeMemberController,
  respondJoinRequestController,
  updateGroupController,
} from "../controllers/group.controller.js";
import {
  createGroupSchema,
  groupIdParamSchema,
  groupMemberParamSchema,
  joinGroupSchema,
  joinRequestParamSchema,
  listGroupsQuerySchema,
  respondJoinRequestSchema,
  updateGroupSchema,
} from "../validations/group.js";

const router = Router();

router.get("/", optionalAuth, validate({ query: listGroupsQuerySchema }), listGroupsController);
router.post("/", requireAuth, validate({ body: createGroupSchema }), createGroupController);
router.get(
  "/:id",
  optionalAuth,
  validate({ params: groupIdParamSchema }),
  getGroupController,
);
router.patch(
  "/:id",
  requireAuth,
  validate({ params: groupIdParamSchema, body: updateGroupSchema }),
  updateGroupController,
);
router.delete(
  "/:id",
  requireAuth,
  validate({ params: groupIdParamSchema }),
  deleteGroupController,
);
router.post(
  "/:id/join",
  requireAuth,
  validate({ params: groupIdParamSchema, body: joinGroupSchema }),
  joinGroupController,
);
router.delete(
  "/:id/leave",
  requireAuth,
  validate({ params: groupIdParamSchema }),
  leaveGroupController,
);
router.get(
  "/:id/join-requests",
  requireAuth,
  validate({ params: groupIdParamSchema }),
  listJoinRequestsController,
);
router.patch(
  "/:id/join-requests/:requestId",
  requireAuth,
  validate({ params: joinRequestParamSchema, body: respondJoinRequestSchema }),
  respondJoinRequestController,
);
router.delete(
  "/:id/members/:memberId",
  requireAuth,
  validate({ params: groupMemberParamSchema }),
  removeMemberController,
);

export default router;

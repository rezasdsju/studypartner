import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  deleteNotificationController,
  listNotificationsController,
  markAllReadController,
  markReadController,
  unreadCountController,
} from "../controllers/notification.controller.js";
import { idParamSchema, paginationQuerySchema } from "../validations/common.js";

const router = Router();
router.use(requireAuth);

router.get("/", validate({ query: paginationQuerySchema }), listNotificationsController);
router.get("/unread-count", unreadCountController);
router.patch("/read-all", markAllReadController);
router.patch("/:id/read", validate({ params: idParamSchema }), markReadController);
router.delete("/:id", validate({ params: idParamSchema }), deleteNotificationController);

export default router;

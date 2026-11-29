import { ObjectId } from "mongodb";
import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
} from "../services/notification.service.js";
import {
  asyncHandler,
  getValid,
  paginationMeta,
  sendSuccess,
} from "../utils/http.js";
import { toObjectId } from "../utils/ids.js";
import type { idParamSchema } from "../validations/common.js";
import { paginationQuerySchema } from "../validations/common.js";

type PaginationQuery = z.infer<typeof paginationQuerySchema>;
type IdParams = z.infer<typeof idParamSchema>;

export const listNotificationsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<PaginationQuery>(req, "query");
  const userId = new ObjectId(user.id);
  const { items, total, unread } = await listNotifications(userId, query.page, query.limit);
  sendSuccess(res, items, 200, {
    ...paginationMeta(query.page, query.limit, total),
    unread,
  });
});

export const unreadCountController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const count = await unreadCount(new ObjectId(user.id));
  sendSuccess(res, { unread: count });
});

export const markReadController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  await markNotificationRead(new ObjectId(user.id), toObjectId(id));
  sendSuccess(res, { read: true });
});

export const markAllReadController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const updated = await markAllNotificationsRead(new ObjectId(user.id));
  sendSuccess(res, { updated });
});

export const deleteNotificationController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  await deleteNotification(new ObjectId(user.id), toObjectId(id));
  sendSuccess(res, { deleted: true });
});

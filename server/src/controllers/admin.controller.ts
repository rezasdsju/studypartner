import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  deleteAdminGroup,
  deleteAdminSession,
  deleteUser,
  getAdminGroupDetail,
  getOverview,
  getPlatformSettings,
  getUserDetail,
  listAdminActivities,
  listAdminGroups,
  listAdminResources,
  listAdminSessions,
  listUsers,
  updateUserStatus,
} from "../services/admin.service.js";
import { deleteResource } from "../services/resource.service.js";
import { listReports, updateReport } from "../services/report.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  adminGroupsQuerySchema,
  adminReportsQuerySchema,
  adminResourcesQuerySchema,
  adminSessionsQuerySchema,
  adminUsersQuerySchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from "../validations/admin.js";
import type { reportIdParamSchema, updateReportSchema } from "../validations/report.js";
import type { resourceIdParamSchema } from "../validations/resource.js";
import type { sessionIdParamSchema } from "../validations/session.js";

type UsersQuery = z.infer<typeof adminUsersQuerySchema>;
type GroupsQuery = z.infer<typeof adminGroupsQuerySchema>;
type ResourcesQuery = z.infer<typeof adminResourcesQuerySchema>;
type SessionsQuery = z.infer<typeof adminSessionsQuerySchema>;
type ReportsQuery = z.infer<typeof adminReportsQuerySchema>;
type UserParams = z.infer<typeof userIdParamSchema>;
type UserStatusBody = z.infer<typeof updateUserStatusSchema>;
type ReportParams = z.infer<typeof reportIdParamSchema>;
type ReportUpdateBody = z.infer<typeof updateReportSchema>;
type ResourceParams = z.infer<typeof resourceIdParamSchema>;
type SessionParams = z.infer<typeof sessionIdParamSchema>;

export const overviewController = asyncHandler(async (_req, res) => {
  sendSuccess(res, await getOverview());
});

export const listUsersController = asyncHandler(async (req, res) => {
  const query = getValid<UsersQuery>(req, "query");
  const { items, total } = await listUsers(query);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getUserController = asyncHandler(async (req, res) => {
  const { id } = getValid<UserParams>(req, "params");
  sendSuccess(res, await getUserDetail(id));
});

export const updateUserStatusController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<UserParams>(req, "params");
  const body = getValid<UserStatusBody>(req, "body");
  const user = await updateUserStatus(admin, id, body.status, body.reason);
  sendSuccess(res, user);
});

export const deleteUserController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<UserParams>(req, "params");
  await deleteUser(admin, id, req.query.confirm === "true");
  sendSuccess(res, { deleted: true });
});

export const listGroupsController = asyncHandler(async (req, res) => {
  const query = getValid<GroupsQuery>(req, "query");
  const { items, total } = await listAdminGroups(query);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getGroupController = asyncHandler(async (req, res) => {
  const { id } = getValid<UserParams>(req, "params");
  sendSuccess(res, await getAdminGroupDetail(id));
});

export const deleteGroupController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<UserParams>(req, "params");
  await deleteAdminGroup(admin, id);
  sendSuccess(res, { deleted: true });
});

export const listSessionsController = asyncHandler(async (req, res) => {
  const query = getValid<SessionsQuery>(req, "query");
  const { items, total } = await listAdminSessions(query);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const deleteSessionController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<SessionParams>(req, "params");
  await deleteAdminSession(admin, id);
  sendSuccess(res, { deleted: true });
});

export const listResourcesController = asyncHandler(async (req, res) => {
  const query = getValid<ResourcesQuery>(req, "query");
  const { items, total } = await listAdminResources(query);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const deleteResourceController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<ResourceParams>(req, "params");
  await deleteResource(admin, id);
  sendSuccess(res, { deleted: true });
});

export const listReportsController = asyncHandler(async (req, res) => {
  const query = getValid<ReportsQuery>(req, "query");
  const { items, total } = await listReports(query);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const updateReportController = asyncHandler(async (req, res) => {
  const admin = currentUser(req);
  const { id } = getValid<ReportParams>(req, "params");
  const body = getValid<ReportUpdateBody>(req, "body");
  sendSuccess(res, await updateReport(admin, id, body));
});

export const activitiesController = asyncHandler(async (_req, res) => {
  sendSuccess(res, await listAdminActivities());
});

export const settingsController = asyncHandler(async (_req, res) => {
  sendSuccess(res, await getPlatformSettings());
});

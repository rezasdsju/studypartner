import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  respondToInvitation,
  updateSession,
} from "../services/session.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  createSessionSchema,
  invitationParamSchema,
  listSessionsQuerySchema,
  respondInvitationSchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from "../validations/session.js";

type ListQuery = z.infer<typeof listSessionsQuerySchema>;
type SessionParams = z.infer<typeof sessionIdParamSchema>;
type InvitationParams = z.infer<typeof invitationParamSchema>;
type CreateBody = z.infer<typeof createSessionSchema>;
type UpdateBody = z.infer<typeof updateSessionSchema>;
type RespondBody = z.infer<typeof respondInvitationSchema>;

export const listSessionsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listSessions(user, {
    page: query.page,
    limit: query.limit,
    scope: query.scope,
    groupId: query.groupId,
    status: query.status,
    q: query.q,
  });
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getSessionController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<SessionParams>(req, "params");
  const session = await getSession(user, id);
  sendSuccess(res, session);
});

export const createSessionController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<CreateBody>(req, "body");
  const session = await createSession(user, body);
  sendSuccess(res, session, 201);
});

export const updateSessionController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<SessionParams>(req, "params");
  const body = getValid<UpdateBody>(req, "body");
  const session = await updateSession(user, id, body);
  sendSuccess(res, session);
});

export const deleteSessionController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<SessionParams>(req, "params");
  await deleteSession(user, id);
  sendSuccess(res, { cancelled: true });
});

export const respondInvitationController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id, invitationId } = getValid<InvitationParams>(req, "params");
  const { action } = getValid<RespondBody>(req, "body");
  const session = await respondToInvitation(user, id, invitationId, action);
  sendSuccess(res, session);
});

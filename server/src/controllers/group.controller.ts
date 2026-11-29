import { ObjectId } from "mongodb";
import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  createGroup,
  deleteGroup,
  getGroup,
  joinGroup,
  leaveGroup,
  listGroups,
  listJoinRequests,
  removeGroupMember,
  respondToJoinRequest,
  updateGroup,
} from "../services/group.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  createGroupSchema,
  groupIdParamSchema,
  groupMemberParamSchema,
  joinGroupSchema,
  joinRequestParamSchema,
  listGroupsQuerySchema,
  respondJoinRequestSchema,
  updateGroupSchema,
} from "../validations/group.js";

type ListQuery = z.infer<typeof listGroupsQuerySchema>;
type GroupParams = z.infer<typeof groupIdParamSchema>;
type MemberParams = z.infer<typeof groupMemberParamSchema>;
type JoinRequestParams = z.infer<typeof joinRequestParamSchema>;
type CreateBody = z.infer<typeof createGroupSchema>;
type UpdateBody = z.infer<typeof updateGroupSchema>;
type JoinBody = z.infer<typeof joinGroupSchema>;
type RespondBody = z.infer<typeof respondJoinRequestSchema>;

export const listGroupsController = asyncHandler(async (req, res) => {
  const query = getValid<ListQuery>(req, "query");
  const viewerId = req.authUser ? new ObjectId(req.authUser.id) : null;
  const { items, total } = await listGroups(
    {
      page: query.page,
      limit: query.limit,
      q: query.q,
      subject: query.subject,
      visibility: query.visibility,
      mine: query.mine === "true",
    },
    viewerId,
  );
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getGroupController = asyncHandler(async (req, res) => {
  const { id } = getValid<GroupParams>(req, "params");
  const viewerId = req.authUser ? new ObjectId(req.authUser.id) : null;
  const group = await getGroup(id, viewerId);
  sendSuccess(res, group);
});

export const createGroupController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<CreateBody>(req, "body");
  const group = await createGroup(user, body);
  sendSuccess(res, group, 201);
});

export const updateGroupController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<GroupParams>(req, "params");
  const body = getValid<UpdateBody>(req, "body");
  const group = await updateGroup(user, id, body as Record<string, unknown>);
  sendSuccess(res, group);
});

export const deleteGroupController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<GroupParams>(req, "params");
  await deleteGroup(user, id);
  sendSuccess(res, { deleted: true });
});

export const joinGroupController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<GroupParams>(req, "params");
  const body = getValid<JoinBody>(req, "body");
  const result = await joinGroup(user, id, body.message);
  sendSuccess(res, result, result.status === "joined" ? 200 : 202);
});

export const leaveGroupController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<GroupParams>(req, "params");
  await leaveGroup(user, id);
  sendSuccess(res, { left: true });
});

export const removeMemberController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id, memberId } = getValid<MemberParams>(req, "params");
  await removeGroupMember(user, id, memberId);
  sendSuccess(res, { removed: true });
});

export const listJoinRequestsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<GroupParams>(req, "params");
  const items = await listJoinRequests(user, id);
  sendSuccess(res, items);
});

export const respondJoinRequestController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id, requestId } = getValid<JoinRequestParams>(req, "params");
  const { action } = getValid<RespondBody>(req, "body");
  await respondToJoinRequest(user, id, requestId, action);
  sendSuccess(res, { handled: true });
});

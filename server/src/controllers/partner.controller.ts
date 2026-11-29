import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  acceptPartnerRequest,
  cancelPartnerRequest,
  listPartners,
  listReceivedRequests,
  listSentRequests,
  rejectPartnerRequest,
  removePartner,
  sendPartnerRequest,
} from "../services/partner.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  createPartnerRequestSchema,
  partnerIdParamSchema,
  partnerListQuerySchema,
} from "../validations/partner.js";

type CreateBody = z.infer<typeof createPartnerRequestSchema>;
type ListQuery = z.infer<typeof partnerListQuerySchema>;
type IdParams = z.infer<typeof partnerIdParamSchema>;

export const sendRequestController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<CreateBody>(req, "body");
  const result = await sendPartnerRequest(user, body);
  sendSuccess(res, result, 201);
});

export const receivedRequestsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listReceivedRequests(user, query.page, query.limit, query.status);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const sentRequestsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listSentRequests(user, query.page, query.limit, query.status);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const acceptRequestController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  const result = await acceptPartnerRequest(user, id);
  sendSuccess(res, result);
});

export const rejectRequestController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  const result = await rejectPartnerRequest(user, id);
  sendSuccess(res, result);
});

export const cancelRequestController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  await cancelPartnerRequest(user, id);
  sendSuccess(res, { cancelled: true });
});

export const listPartnersController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listPartners(user, query.page, query.limit);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const removePartnerController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  await removePartner(user, id);
  sendSuccess(res, { removed: true });
});

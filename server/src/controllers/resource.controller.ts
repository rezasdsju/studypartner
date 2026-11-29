import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  createResource,
  deleteResource,
  getResource,
  listResources,
} from "../services/resource.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  createResourceSchema,
  listResourcesQuerySchema,
  resourceIdParamSchema,
} from "../validations/resource.js";

type ListQuery = z.infer<typeof listResourcesQuerySchema>;
type IdParams = z.infer<typeof resourceIdParamSchema>;
type CreateBody = z.infer<typeof createResourceSchema>;

export const listResourcesController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listResources(user, {
    page: query.page,
    limit: query.limit,
    q: query.q,
    subject: query.subject,
    type: query.type,
    groupId: query.groupId,
    mine: query.mine === "true",
  });
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getResourceController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  const resource = await getResource(user, id);
  sendSuccess(res, resource);
});

export const createResourceController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<CreateBody>(req, "body");
  const resource = await createResource(user, body);
  sendSuccess(res, resource, 201);
});

export const deleteResourceController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<IdParams>(req, "params");
  await deleteResource(user, id);
  sendSuccess(res, { deleted: true });
});

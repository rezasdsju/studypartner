import { ObjectId } from "mongodb";
import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import {
  getMyProfile,
  getScholarById,
  getSuggestedScholars,
  listScholars,
  updateMyProfile,
} from "../services/scholar.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  listScholarsQuerySchema,
  scholarIdParamSchema,
  suggestionsQuerySchema,
  updateProfileSchema,
} from "../validations/scholar.js";

type ListQuery = z.infer<typeof listScholarsQuerySchema>;
type SuggestionsQuery = z.infer<typeof suggestionsQuerySchema>;
type ScholarParams = z.infer<typeof scholarIdParamSchema>;
type UpdateProfileBody = z.infer<typeof updateProfileSchema>;

export const listScholarsController = asyncHandler(async (req, res) => {
  const query = getValid<ListQuery>(req, "query");
  const viewerId = req.authUser ? new ObjectId(req.authUser.id) : null;
  const { items, total } = await listScholars(
    {
      page: query.page,
      limit: query.limit,
      q: query.q,
      subject: query.subject,
      educationLevel: query.educationLevel,
      institution: query.institution,
      availability: query.availability,
    },
    viewerId,
  );
  sendPaginated(res, items, query.page, query.limit, total);
});

export const getMeController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const result = await getMyProfile(new ObjectId(user.id));
  sendSuccess(res, result);
});

export const updateMeController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<UpdateProfileBody>(req, "body");
  const result = await updateMyProfile(user, body as Record<string, unknown>);
  sendSuccess(res, result);
});

export const getScholarController = asyncHandler(async (req, res) => {
  const { id } = getValid<ScholarParams>(req, "params");
  const viewerId = req.authUser ? new ObjectId(req.authUser.id) : null;
  const result = await getScholarById(id, viewerId, req.authUser?.role ?? null);
  sendSuccess(res, result);
});

export const suggestionsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { limit } = getValid<SuggestionsQuery>(req, "query");
  const items = await getSuggestedScholars(new ObjectId(user.id), limit);
  sendSuccess(res, items);
});

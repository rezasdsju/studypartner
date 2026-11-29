import { z } from "zod";
import {
  GROUP_VISIBILITIES,
  SUBJECTS,
  objectIdSchema,
  paginationQuerySchema,
} from "./common.js";

const coverImageSchema = z.union([z.literal(""), z.string().url().max(2048)]).optional();

export const createGroupSchema = z.object({
  name: z.string().trim().min(3, "Group name must be at least 3 characters.").max(80),
  description: z.string().trim().min(10, "Describe the group in at least 10 characters.").max(2000),
  subject: z.enum(SUBJECTS),
  coverImage: coverImageSchema,
  maxMembers: z.coerce.number().int().min(2).max(100),
  visibility: z.enum(GROUP_VISIBILITIES),
});

export const updateGroupSchema = z.object({
  name: z.string().trim().min(3).max(80).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  subject: z.enum(SUBJECTS).optional(),
  coverImage: coverImageSchema,
  maxMembers: z.coerce.number().int().min(2).max(100).optional(),
  visibility: z.enum(GROUP_VISIBILITIES).optional(),
});

export const listGroupsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  subject: z.union([z.enum(SUBJECTS), z.literal("")]).optional(),
  visibility: z.enum(GROUP_VISIBILITIES).optional(),
  mine: z.enum(["true", "false"]).optional(),
});

export const joinGroupSchema = z.object({
  message: z.string().trim().max(600).optional().default(""),
});

export const groupIdParamSchema = z.object({ id: objectIdSchema });
export const groupMemberParamSchema = z.object({ id: objectIdSchema, memberId: objectIdSchema });
export const joinRequestParamSchema = z.object({
  id: objectIdSchema,
  requestId: objectIdSchema,
});

export const respondJoinRequestSchema = z.object({
  action: z.enum(["accept", "reject"]),
});

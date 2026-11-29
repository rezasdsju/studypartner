import { z } from "zod";
import {
  SESSION_STATUSES,
  objectIdSchema,
  paginationQuerySchema,
  reportStatuses,
  reportTargetTypes,
} from "./common.js";

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(500).optional().default(""),
});

export const adminGroupsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  subject: z.string().trim().max(80).optional(),
});

export const adminResourcesQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(80).optional(),
  type: z.enum(["pdf", "document", "link", "notes"]).optional(),
});

export const adminSessionsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  status: z.enum(SESSION_STATUSES).optional(),
});

export const adminReportsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(reportStatuses).optional(),
  targetType: z.enum(reportTargetTypes).optional(),
});

export const userIdParamSchema = z.object({ id: objectIdSchema });

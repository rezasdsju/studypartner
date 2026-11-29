import { z } from "zod";
import { RESOURCE_TYPES, SUBJECTS, objectIdSchema, paginationQuerySchema } from "./common.js";

export const createResourceSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(160),
  description: z.string().trim().max(2000).optional().default(""),
  subject: z.enum(SUBJECTS),
  type: z.enum(RESOURCE_TYPES),
  url: z.string().url("Provide a valid file or external URL.").max(2048),
  groupId: z.union([objectIdSchema, z.literal(""), z.null()]).optional(),
});

export const listResourcesQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  subject: z.union([z.enum(SUBJECTS), z.literal("")]).optional(),
  type: z.union([z.enum(RESOURCE_TYPES), z.literal("")]).optional(),
  groupId: objectIdSchema.optional(),
  mine: z.enum(["true", "false"]).optional(),
});

export const resourceIdParamSchema = z.object({ id: objectIdSchema });

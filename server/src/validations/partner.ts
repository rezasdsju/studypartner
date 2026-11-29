import { z } from "zod";
import { objectIdSchema, paginationQuerySchema } from "./common.js";

export const createPartnerRequestSchema = z.object({
  toUserId: objectIdSchema,
  message: z.string().trim().max(600).optional().default(""),
});

export const partnerListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["pending", "accepted", "rejected", "cancelled"]).optional(),
});

export const partnerIdParamSchema = z.object({ id: objectIdSchema });

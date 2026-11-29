import { z } from "zod";
import {
  objectIdSchema,
  paginationQuerySchema,
  reportStatuses,
  reportTargetTypes,
} from "./common.js";

export const createReportSchema = z.object({
  targetType: z.enum(reportTargetTypes),
  targetId: objectIdSchema,
  reason: z.string().trim().min(3, "Add a short reason.").max(160),
  details: z.string().trim().max(1500).optional().default(""),
});

export const listReportsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(reportStatuses).optional(),
  targetType: z.enum(reportTargetTypes).optional(),
});

export const updateReportSchema = z.object({
  status: z.enum(reportStatuses),
  resolutionNote: z.string().trim().max(1000).optional().default(""),
  action: z.enum(["none", "suspend_user", "delete_content"]).optional().default("none"),
});

export const reportIdParamSchema = z.object({ id: objectIdSchema });

import { z } from "zod";
import {
  MEETING_TYPES,
  SESSION_STATUSES,
  SUBJECTS,
  dateStringSchema,
  objectIdSchema,
  paginationQuerySchema,
  timeStringSchema,
} from "./common.js";

const baseSessionShape = {
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  subject: z.enum(SUBJECTS),
  date: dateStringSchema,
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  meetingType: z.enum(MEETING_TYPES),
  location: z.string().trim().max(240).optional().default(""),
  meetingLink: z.union([z.literal(""), z.string().url().max(2048)]).optional().default(""),
  groupId: z.union([objectIdSchema, z.literal(""), z.null()]).optional(),
  inviteeIds: z.array(objectIdSchema).max(100).optional().default([]),
};

function validateSessionWindow(
  value: { startTime?: string; endTime?: string; meetingType?: "online" | "offline"; location?: string; meetingLink?: string },
  ctx: z.RefinementCtx,
) {
  if (value.startTime && value.endTime && value.endTime <= value.startTime) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "The end time must be after the start time.",
    });
  }
  if (value.meetingType === "online" && !value.meetingLink) {
    ctx.addIssue({
      code: "custom",
      path: ["meetingLink"],
      message: "Add a meeting link for online sessions.",
    });
  }
  if (value.meetingType === "offline" && !value.location) {
    ctx.addIssue({
      code: "custom",
      path: ["location"],
      message: "Add a location for in-person sessions.",
    });
  }
}

export const createSessionSchema = z.object(baseSessionShape).superRefine(validateSessionWindow);

export const updateSessionSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    subject: z.enum(SUBJECTS).optional(),
    date: dateStringSchema.optional(),
    startTime: timeStringSchema.optional(),
    endTime: timeStringSchema.optional(),
    meetingType: z.enum(MEETING_TYPES).optional(),
    location: z.string().trim().max(240).optional(),
    meetingLink: z.union([z.literal(""), z.string().url().max(2048)]).optional(),
    groupId: z.union([objectIdSchema, z.literal(""), z.null()]).optional(),
    status: z.enum(SESSION_STATUSES).optional(),
    inviteeIds: z.array(objectIdSchema).max(100).optional(),
  })
  .superRefine(validateSessionWindow);

export const listSessionsQuerySchema = paginationQuerySchema.extend({
  scope: z.enum(["upcoming", "past", "all", "invited", "organized"]).default("upcoming"),
  groupId: objectIdSchema.optional(),
  status: z.enum(SESSION_STATUSES).optional(),
  q: z.string().trim().max(120).optional(),
});

export const sessionIdParamSchema = z.object({ id: objectIdSchema });
export const invitationParamSchema = z.object({
  id: objectIdSchema,
  invitationId: objectIdSchema,
});
export const respondInvitationSchema = z.object({ action: z.enum(["accept", "decline"]) });

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

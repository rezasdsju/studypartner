import { z } from "zod";
import {
  AVAILABLE_DAYS,
  EDUCATION_LEVELS,
  PREFERRED_TIMES,
  STUDY_METHODS,
  SUBJECTS,
  objectIdSchema,
  paginationQuerySchema,
} from "./common.js";

const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalUrl = z.union([z.literal(""), z.string().url().max(2048)]).optional();

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(80).optional(),
  image: optionalUrl,
  bio: optionalText(1200),
  institution: optionalText(160),
  educationLevel: z.union([z.enum(EDUCATION_LEVELS), z.literal("")]).optional(),
  department: optionalText(160),
  subjects: z.array(z.enum(SUBJECTS)).max(12).optional(),
  studyMethods: z.array(z.enum(STUDY_METHODS)).max(8).optional(),
  availableDays: z.array(z.enum(AVAILABLE_DAYS)).max(7).optional(),
  preferredTime: z.union([z.enum(PREFERRED_TIMES), z.literal("")]).optional(),
  learningGoals: optionalText(1000),
  location: optionalText(160),
  visibility: z.enum(["public", "private"]).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const listScholarsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  subject: z.union([z.enum(SUBJECTS), z.literal("")]).optional(),
  educationLevel: z.union([z.enum(EDUCATION_LEVELS), z.literal("")]).optional(),
  institution: z.string().trim().max(160).optional(),
  availability: z.union([z.enum(AVAILABLE_DAYS), z.literal("")]).optional(),
});

export const scholarIdParamSchema = z.object({ id: objectIdSchema });

export const suggestionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(24).default(6),
});

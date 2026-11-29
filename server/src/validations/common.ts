import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier.");

export const idParamSchema = z.object({ id: objectIdSchema });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
});

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format.")
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()), "Invalid date.");

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time in HH:mm (24h) format.");

export const EDUCATION_LEVELS = [
  "High School",
  "Undergraduate",
  "Postgraduate",
  "PhD",
  "Other",
] as const;

export const STUDY_METHODS = [
  "In-person",
  "Online",
  "Group discussion",
  "Flashcards",
  "Practice problems",
  "Note sharing",
  "Teaching others",
] as const;

export const AVAILABLE_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const PREFERRED_TIMES = ["Morning", "Afternoon", "Evening", "Night", "Flexible"] as const;

export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Engineering",
  "Economics",
  "Business",
  "Law",
  "Medicine",
  "Psychology",
  "History",
  "Literature",
  "Languages",
  "Philosophy",
  "Art & Design",
  "Other",
] as const;

export const RESOURCE_TYPES = ["pdf", "document", "link", "notes"] as const;

export const GROUP_VISIBILITIES = ["public", "private"] as const;

export const MEETING_TYPES = ["online", "offline"] as const;

export const SESSION_STATUSES = ["scheduled", "completed", "cancelled"] as const;

export const reportTargetTypes = ["user", "group", "resource", "session"] as const;

export const reportStatuses = ["open", "reviewed", "resolved", "dismissed"] as const;

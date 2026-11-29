import type { ObjectId } from "mongodb";
import type { ScholarProfileDoc } from "../types/index.js";
import { idString } from "./ids.js";

export interface RawUserLike {
  _id?: ObjectId | string;
  name?: unknown;
  email?: unknown;
  image?: unknown;
  role?: unknown;
  status?: unknown;
  createdAt?: unknown;
}

export interface SerializedUser {
  id: string;
  name: string;
  image: string | null;
  email?: string;
  role?: string;
  status?: string;
  createdAt?: string;
}

export function serializeUser(
  user: RawUserLike | null | undefined,
  options: { includeEmail?: boolean; includeRole?: boolean } = {},
): SerializedUser | null {
  if (!user) return null;
  if (user._id === undefined || user._id === null) return null;
  const result: SerializedUser = {
    id: idString(user._id),
    name: typeof user.name === "string" ? user.name : "Scholar",
    image: typeof user.image === "string" && user.image.length > 0 ? user.image : null,
  };
  if (options.includeEmail && typeof user.email === "string") result.email = user.email;
  if (options.includeRole) {
    result.role = typeof user.role === "string" ? user.role : "scholar";
    result.status = typeof user.status === "string" ? user.status : "active";
  }
  if (user.createdAt instanceof Date) result.createdAt = user.createdAt.toISOString();
  return result;
}

export interface SerializedProfile {
  id: string;
  userId: string;
  bio: string;
  institution: string;
  educationLevel: string;
  department: string;
  subjects: string[];
  studyMethods: string[];
  availableDays: string[];
  preferredTime: string;
  learningGoals: string;
  location: string;
  visibility: "public" | "private";
  createdAt?: string;
  updatedAt?: string;
}

export function serializeProfile(
  profile: (ScholarProfileDoc & { _id?: ObjectId }) | null | undefined,
): SerializedProfile | null {
  if (!profile) return null;
  return {
    id: profile._id ? idString(profile._id) : "",
    userId: idString(profile.userId),
    bio: profile.bio ?? "",
    institution: profile.institution ?? "",
    educationLevel: profile.educationLevel ?? "",
    department: profile.department ?? "",
    subjects: profile.subjects ?? [],
    studyMethods: profile.studyMethods ?? [],
    availableDays: profile.availableDays ?? [],
    preferredTime: profile.preferredTime ?? "",
    learningGoals: profile.learningGoals ?? "",
    location: profile.location ?? "",
    visibility: profile.visibility === "private" ? "private" : "public",
    createdAt: profile.createdAt instanceof Date ? profile.createdAt.toISOString() : undefined,
    updatedAt: profile.updatedAt instanceof Date ? profile.updatedAt.toISOString() : undefined,
  };
}

export function iso(value: Date | null | undefined): string | null {
  return value instanceof Date ? value.toISOString() : null;
}

export function isoRequired(value: Date | null | undefined): string {
  return value instanceof Date ? value.toISOString() : new Date(0).toISOString();
}

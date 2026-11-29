import type { ScholarProfile } from "@/types";

const checks: Array<{ key: keyof ScholarProfile; label: string; isFilled: (value: unknown) => boolean }> = [
  { key: "bio", label: "a short bio", isFilled: (value) => typeof value === "string" && value.trim().length >= 20 },
  { key: "institution", label: "your institution", isFilled: (value) => typeof value === "string" && value.trim().length > 0 },
  { key: "educationLevel", label: "your education level", isFilled: (value) => typeof value === "string" && value.length > 0 },
  { key: "subjects", label: "at least one subject", isFilled: (value) => Array.isArray(value) && value.length > 0 },
  { key: "studyMethods", label: "your study style", isFilled: (value) => Array.isArray(value) && value.length > 0 },
  { key: "availableDays", label: "your availability", isFilled: (value) => Array.isArray(value) && value.length > 0 },
  { key: "preferredTime", label: "a preferred study time", isFilled: (value) => typeof value === "string" && value.length > 0 },
  { key: "learningGoals", label: "your learning goals", isFilled: (value) => typeof value === "string" && value.trim().length > 0 },
];

export function profileCompletion(profile: ScholarProfile | null | undefined): {
  percent: number;
  missing: string[];
} {
  if (!profile) return { percent: 0, missing: checks.map((check) => check.label) };
  const missing = checks
    .filter((check) => !check.isFilled(profile[check.key]))
    .map((check) => check.label);
  const filled = checks.length - missing.length;
  return { percent: Math.round((filled / checks.length) * 100), missing };
}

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

export const RESOURCE_TYPES = [
  { value: "pdf", label: "PDF" },
  { value: "document", label: "Document" },
  { value: "link", label: "Link" },
  { value: "notes", label: "Notes" },
] as const;

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  pdf: "PDF",
  document: "Document",
  link: "Link",
  notes: "Notes",
};

export const REPORT_REASONS = [
  "Harassment or abuse",
  "Spam or misleading content",
  "Inappropriate content",
  "Academic dishonesty",
  "Impersonation",
  "Other",
] as const;

export const NAV_SCHOLAR = [
  { href: "/dashboard/scholar", label: "Overview", icon: "LayoutDashboard" },
  { href: "/dashboard/scholar/find-partners", label: "Find partners", icon: "Search" },
  { href: "/dashboard/scholar/partners", label: "My partners", icon: "Users" },
  { href: "/dashboard/scholar/requests", label: "Requests", icon: "UserPlus" },
  { href: "/dashboard/scholar/groups", label: "Study groups", icon: "UsersRound" },
  { href: "/dashboard/scholar/sessions", label: "Sessions", icon: "CalendarClock" },
  { href: "/dashboard/scholar/resources", label: "Resources", icon: "Library" },
  { href: "/dashboard/scholar/profile", label: "My profile", icon: "UserCircle" },
] as const;

export const NAV_ADMIN = [
  { href: "/dashboard/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/dashboard/admin/users", label: "Scholars", icon: "Users" },
  { href: "/dashboard/admin/groups", label: "Groups", icon: "UsersRound" },
  { href: "/dashboard/admin/sessions", label: "Sessions", icon: "CalendarClock" },
  { href: "/dashboard/admin/resources", label: "Resources", icon: "Library" },
  { href: "/dashboard/admin/reports", label: "Reports", icon: "Flag" },
  { href: "/dashboard/admin/settings", label: "Platform", icon: "Settings" },
] as const;

export const PAGE_SIZE = 12;

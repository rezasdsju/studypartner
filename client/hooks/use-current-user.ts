"use client";

import { useSession } from "@/lib/auth-client";
import type { Role, UserStatus } from "@/types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  status: UserStatus;
}

export function useCurrentUser() {
  const { data, isPending, refetch } = useSession();

  const raw = data?.user as unknown as Record<string, unknown> | undefined;
  const user: SessionUser | null = raw
    ? {
        id: String(raw.id),
        name: typeof raw.name === "string" ? raw.name : "Scholar",
        email: typeof raw.email === "string" ? raw.email : "",
        image: typeof raw.image === "string" && raw.image.length > 0 ? raw.image : null,
        role: raw.role === "admin" ? "admin" : "scholar",
        status: raw.status === "suspended" ? "suspended" : "active",
      }
    : null;

  return {
    user,
    isPending,
    isAuthenticated: Boolean(user),
    refetch,
  };
}

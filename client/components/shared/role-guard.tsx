"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/use-current-user";
import { FullPageLoader } from "@/components/shared/loading";
import type { Role } from "@/types";

export function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, isPending } = useCurrentUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== role) {
      router.replace("/forbidden");
    }
  }, [isPending, user, role, router, pathname]);

  if (isPending || !user || user.role !== role) {
    return <FullPageLoader />;
  }

  return <>{children}</>;
}

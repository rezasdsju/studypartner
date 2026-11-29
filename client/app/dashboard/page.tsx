"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/use-current-user";
import { FullPageLoader } from "@/components/shared/loading";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { user, isPending } = useCurrentUser();

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/sign-in?redirect=%2Fdashboard");
      return;
    }
    router.replace(user.role === "admin" ? "/dashboard/admin" : "/dashboard/scholar");
  }, [isPending, user, router]);

  return <FullPageLoader label="Opening your dashboard…" />;
}

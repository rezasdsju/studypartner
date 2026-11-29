import { RoleGuard } from "@/components/shared/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function ScholarDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="scholar">
      <DashboardShell role="scholar">{children}</DashboardShell>
    </RoleGuard>
  );
}

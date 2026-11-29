import { RoleGuard } from "@/components/shared/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="admin">
      <DashboardShell role="admin">{children}</DashboardShell>
    </RoleGuard>
  );
}

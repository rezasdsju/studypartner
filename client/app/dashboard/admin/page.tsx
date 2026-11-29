"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Flag,
  Library,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  UsersRound,
} from "lucide-react";
import { apiGet, errorMessage } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminOverview } from "@/types";

const reportStatusVariant = {
  open: "warning",
  reviewed: "default",
  resolved: "success",
  dismissed: "secondary",
} as const;

export default function AdminOverviewPage() {
  const query = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => apiGet<AdminOverview>("/api/admin/overview"),
  });

  const data = query.data;
  const stats = data?.stats;

  if (query.isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load the platform overview"
        description={errorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Platform overview"
        description="A live view of scholars, collaboration, and moderation across StudyPartner."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/admin/scholars">
                <Users className="size-4" /> Manage scholars
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/admin/reports">
                <Flag className="size-4" /> Review reports
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scholars"
          value={stats?.totalScholars ?? 0}
          icon={Users}
          hint={`${stats?.activeScholars ?? 0} active`}
          loading={query.isLoading}
        />
        <StatCard
          label="Study groups"
          value={stats?.totalGroups ?? 0}
          icon={UsersRound}
          hint="Across all subjects"
          tone="accent"
          loading={query.isLoading}
        />
        <StatCard
          label="Study sessions"
          value={stats?.totalSessions ?? 0}
          icon={CalendarClock}
          hint={`${stats?.upcomingSessions ?? 0} upcoming`}
          tone="success"
          loading={query.isLoading}
        />
        <StatCard
          label="Open reports"
          value={stats?.pendingReports ?? 0}
          icon={Flag}
          hint="Waiting for moderation"
          tone={stats && stats.pendingReports > 0 ? "destructive" : "primary"}
          loading={query.isLoading}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-warning/20 text-warning-foreground">
              <UserX className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Suspended
              </p>
              <p className="text-xl font-semibold tabular-nums">{stats?.suspendedScholars ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-success/15 text-success">
              <BookOpenCheck className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Completed sessions
              </p>
              <p className="text-xl font-semibold tabular-nums">
                {stats?.completedSessions ?? 0}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Library className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Resources shared
              </p>
              <p className="text-xl font-semibold tabular-nums">{stats?.totalResources ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base">Newest scholars</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/users">
                View all <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {query.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : data && data.recentUsers.length > 0 ? (
              <ul className="divide-y">
                {data.recentUsers.map((user) => (
                  <li key={user.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <Avatar className="size-9">
                      {user.image && <AvatarImage src={user.image} alt={user.name} />}
                      <AvatarFallback>{initials(user.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={user.status === "suspended" ? "destructive" : "success"}>
                        {user.status === "suspended" ? "Suspended" : "Active"}
                      </Badge>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No scholars have joined yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base">Recent reports</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/reports">
                Review queue <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {query.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : data && data.recentReports.length > 0 ? (
              <ul className="divide-y">
                {data.recentReports.map((report) => (
                  <li key={report.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{report.reason}</p>
                      <p className="text-xs text-muted-foreground">
                        {report.targetType} · {timeAgo(report.createdAt)}
                      </p>
                    </div>
                    <Badge
                      variant={reportStatusVariant[report.status]}
                      className="shrink-0 capitalize"
                    >
                      {report.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 text-success" /> No reports have been submitted.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" /> Moderation shortcuts
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/dashboard/admin/users", label: "Scholars", icon: UserCheck },
            { href: "/dashboard/admin/groups", label: "Groups", icon: UsersRound },
            { href: "/dashboard/admin/sessions", label: "Sessions", icon: CalendarClock },
            { href: "/dashboard/admin/resources", label: "Resources", icon: Library },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 rounded-xl border p-3 text-sm font-medium transition-colors hover:border-primary/30 hover:bg-primary/5"
            >
              <item.icon className="size-4 text-primary" />
              {item.label}
              <ArrowRight className="ml-auto size-3.5 text-muted-foreground" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

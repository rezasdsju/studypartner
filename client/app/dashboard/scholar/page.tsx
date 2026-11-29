"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock3,
  Search,
  Sparkles,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { profileCompletion } from "@/lib/profile";
import { timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PartnerRequestDialog } from "@/components/partners/partner-request-dialog";
import { ScholarProfileDialog } from "@/components/scholars/scholar-profile-dialog";
import { SessionCard } from "@/components/sessions/session-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardData, PartnerRequest, ScholarListItem, ScholarProfile, User } from "@/types";

function RequestRow({
  request,
  onRespond,
  busy,
}: {
  request: PartnerRequest;
  onRespond: (action: "accept" | "reject") => void;
  busy: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-card p-3.5">
      <Avatar className="size-9">
        {request.otherUser?.image && (
          <AvatarImage src={request.otherUser.image} alt={request.otherUser.name} />
        )}
        <AvatarFallback>{initials(request.otherUser?.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="text-sm font-medium">{request.otherUser?.name ?? "Scholar"}</p>
          <span className="text-[11px] text-muted-foreground">{timeAgo(request.createdAt)}</span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {request.message || "Would like to study together."}
        </p>
        <div className="mt-2 flex gap-2">
          <Button
            size="sm"
            className="h-7 text-xs"
            disabled={busy}
            onClick={() => onRespond("accept")}
          >
            <Check className="size-3.5" /> Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={busy}
            onClick={() => onRespond("reject")}
          >
            <X className="size-3.5" /> Decline
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ScholarDashboardPage() {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [profileTarget, setProfileTarget] = useState<ScholarListItem | null>(null);
  const [requestTarget, setRequestTarget] = useState<ScholarListItem | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const dashboard = useQuery({
    queryKey: ["dashboard", "scholar"],
    queryFn: () => apiGet<DashboardData>("/api/dashboard/scholar"),
  });

  const me = useQuery({
    queryKey: ["scholars", "me"],
    queryFn: () => apiGet<{ user: User; profile: ScholarProfile | null }>("/api/scholars/me"),
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "reject" }) =>
      apiSend(`/api/partner-requests/${id}/${action}`, "PATCH"),
    onMutate: ({ id }) => setRespondingId(id),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.action === "accept" ? "You have a new study partner" : "Request declined",
      );
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["partner-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setRespondingId(null),
  });

  const data = dashboard.data;
  const stats = data?.stats;
  const completion = profileCompletion(me.data?.profile);
  const firstName = user?.name?.split(/\s+/)[0] ?? "there";
  const showCompletion = Boolean(me.data) && completion.percent < 100;

  if (dashboard.isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your dashboard"
        description={errorMessage(dashboard.error)}
        action={
          <Button variant="outline" onClick={() => dashboard.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your study workspace"
        title={`Welcome back, ${firstName}`}
        description="Here's what is happening across your partners, groups, and sessions."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/scholar/find-partners">
                <Search className="size-4" /> Find partners
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/scholar/sessions">
                <CalendarPlus className="size-4" /> Schedule session
              </Link>
            </Button>
          </>
        }
      />

      {showCompletion && (
        <Card className="overflow-hidden border-primary/25 bg-gradient-to-br from-primary/8 via-card to-accent/30">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles className="size-4 text-primary" /> Your profile is {completion.percent}%
                complete
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add {completion.missing.slice(0, 3).join(", ")}
                {completion.missing.length > 3 ? ` and ${completion.missing.length - 3} more` : ""}{" "}
                to get better partner matches.
              </p>
              <Progress value={completion.percent} className="mt-3 h-1.5 max-w-md" />
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link href="/dashboard/scholar/profile">
                Complete profile <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Study partners"
          value={stats?.partners ?? 0}
          icon={Users}
          hint="Mutual connections"
          loading={dashboard.isLoading}
        />
        <StatCard
          label="Pending requests"
          value={stats?.pendingRequests ?? 0}
          icon={UserPlus}
          hint="Waiting for your reply"
          tone="warning"
          loading={dashboard.isLoading}
        />
        <StatCard
          label="Study groups"
          value={stats?.joinedGroups ?? 0}
          icon={UsersRound}
          hint="Groups you belong to"
          tone="accent"
          loading={dashboard.isLoading}
        />
        <StatCard
          label="Upcoming sessions"
          value={stats?.upcomingSessions ?? 0}
          icon={CalendarPlus}
          hint={`${stats?.completedSessions ?? 0} completed so far`}
          tone="success"
          loading={dashboard.isLoading}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-base">Upcoming sessions</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Your next few study blocks, in order.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/scholar/sessions">
                View all <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-xl" />
              ))
            ) : data && data.upcomingSessions.length > 0 ? (
              data.upcomingSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            ) : (
              <EmptyState
                icon={Clock3}
                title="No sessions on the calendar"
                description="Schedule a session with a partner or group and it will show up here."
                action={
                  <Button asChild size="sm">
                    <Link href="/dashboard/scholar/sessions">
                      <CalendarPlus className="size-4" /> Schedule a session
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-base">Suggested partners</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Matched to your profile.</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/scholar/find-partners">
                Browse <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {dashboard.isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-xl" />
              ))
            ) : data && data.suggestions.length > 0 ? (
              data.suggestions.map((scholar) => (
                <div
                  key={scholar.id}
                  className="flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors hover:bg-muted/40"
                >
                  <Avatar className="size-9">
                    {scholar.image && <AvatarImage src={scholar.image} alt={scholar.name} />}
                    <AvatarFallback>{initials(scholar.name)}</AvatarFallback>
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => setProfileTarget(scholar)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium">{scholar.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {scholar.matchReasons?.[0] ?? scholar.profile?.educationLevel ?? "Scholar"}
                    </p>
                  </button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Send partner request to ${scholar.name}`}
                    onClick={() => setRequestTarget(scholar)}
                  >
                    <UserPlus className="size-3.5" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                No suggestions yet. Add subjects and availability to your profile to improve
                matching.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              Partner requests
              {stats && stats.pendingRequests > 0 && (
                <Badge variant="warning">{stats.pendingRequests} new</Badge>
              )}
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/scholar/requests">
                All requests <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {dashboard.isLoading ? (
              Array.from({ length: 2 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-xl" />
              ))
            ) : data && data.incomingRequests.length > 0 ? (
              data.incomingRequests.map((request) => (
                <RequestRow
                  key={request.id}
                  request={request}
                  busy={respondingId === request.id}
                  onRespond={(action) => respond.mutate({ id: request.id, action })}
                />
              ))
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="You're all caught up"
                description="No partner requests are waiting for a reply."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-muted-foreground" /> Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : data && data.activities.length > 0 ? (
              <ol className="relative space-y-4 border-l border-border pl-4">
                {data.activities.map((item) => (
                  <li key={item.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-primary ring-4 ring-background" />
                    <p className="text-sm leading-snug">{item.message}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {timeAgo(item.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                Your activity will appear here as you connect, join, and study.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <ScholarProfileDialog
        scholar={profileTarget}
        open={Boolean(profileTarget)}
        onOpenChange={(open) => !open && setProfileTarget(null)}
        footer={
          profileTarget ? (
            <Button onClick={() => { setRequestTarget(profileTarget); setProfileTarget(null); }}>
              <UserPlus className="size-4" /> Send partner request
            </Button>
          ) : null
        }
      />

      <PartnerRequestDialog
        scholar={requestTarget}
        open={Boolean(requestTarget)}
        onOpenChange={(open) => !open && setRequestTarget(null)}
      />
    </div>
  );
}

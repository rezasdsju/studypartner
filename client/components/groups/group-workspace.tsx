"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CalendarPlus,
  Check,
  Crown,
  Globe2,
  Library,
  Lock,
  LogOut,
  Pencil,
  ShieldAlert,
  Trash2,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";
import { GroupFormDialog } from "@/components/groups/group-form-dialog";
import { ResourceCard } from "@/components/resources/resource-card";
import { SessionCard } from "@/components/sessions/session-card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ReportDialog } from "@/components/shared/report-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { Group, GroupMember, JoinRequest, Resource, StudySession } from "@/types";

export function GroupWorkspace({ groupId }: { groupId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<GroupMember | null>(null);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  const groupQuery = useQuery({
    queryKey: ["group", groupId],
    queryFn: () => apiGet<Group>(`/api/study-groups/${groupId}`),
  });

  const group = groupQuery.data;
  const isManager = Boolean(group?.isManager);
  const isCreator = Boolean(group?.isCreator);

  const requestsQuery = useQuery({
    queryKey: ["group", groupId, "join-requests"],
    queryFn: () => apiGet<JoinRequest[]>(`/api/study-groups/${groupId}/join-requests`),
    enabled: isManager,
  });

  const sessionsQuery = useQuery({
    queryKey: ["sessions", "group", groupId],
    queryFn: () =>
      apiList<StudySession>(`/api/study-sessions?groupId=${groupId}&scope=all&limit=5`),
    enabled: Boolean(group?.isMember),
  });

  const resourcesQuery = useQuery({
    queryKey: ["resources", "group", groupId],
    queryFn: () => apiList<Resource>(`/api/resources?groupId=${groupId}&limit=5`),
    enabled: Boolean(group?.isMember),
  });

  const respond = useMutation({
    mutationFn: ({ requestId, action }: { requestId: string; action: "accept" | "reject" }) =>
      apiSend(`/api/study-groups/${groupId}/join-requests/${requestId}`, "PATCH", { action }),
    onMutate: ({ requestId }) => setBusyRequestId(requestId),
    onSuccess: (_data, variables) => {
      toast.success(variables.action === "accept" ? "Member added" : "Request declined");
      void queryClient.invalidateQueries({ queryKey: ["group", groupId] });
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setBusyRequestId(null),
  });

  const removeMember = useMutation({
    mutationFn: (memberId: string) =>
      apiSend(`/api/study-groups/${groupId}/members/${memberId}`, "DELETE"),
    onSuccess: () => {
      toast.success("Member removed");
      void queryClient.invalidateQueries({ queryKey: ["group", groupId] });
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const leave = useMutation({
    mutationFn: () => apiSend(`/api/study-groups/${groupId}/leave`, "DELETE"),
    onSuccess: () => {
      toast.success("You left the group");
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push("/dashboard/scholar/groups");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const removeGroup = useMutation({
    mutationFn: () => apiSend(`/api/study-groups/${groupId}`, "DELETE"),
    onSuccess: () => {
      toast.success("Group deleted");
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push("/dashboard/scholar/groups");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (groupQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (groupQuery.isError || !group) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Group unavailable"
        description={groupQuery.isError ? errorMessage(groupQuery.error) : "This group may have been deleted."}
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/groups">Back to groups</Link>
          </Button>
        }
      />
    );
  }

  const members = group.members ?? [];
  const pendingRequests = requestsQuery.data ?? [];
  const fill = Math.min(100, Math.round((group.memberCount / Math.max(1, group.maxMembers)) * 100));
  const canManage = isManager || user?.role === "admin";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/scholar/groups"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All study groups
      </Link>

      <Card className="overflow-hidden">
        <div className="relative h-32 bg-gradient-to-br from-primary/25 via-accent/60 to-secondary sm:h-40">
          {group.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={group.coverImage}
              alt={`${group.name} cover`}
              className="size-full object-cover"
            />
          )}
        </div>
        <CardContent className="-mt-10 space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-end gap-3">
              <span className="grid size-16 place-items-center rounded-2xl border-4 border-background bg-primary text-primary-foreground shadow-sm">
                <Users className="size-7" />
              </span>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{group.name}</h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{group.subject}</span>
                  <span className="text-border">·</span>
                  <span className="inline-flex items-center gap-1">
                    {group.visibility === "private" ? (
                      <Lock className="size-3" />
                    ) : (
                      <Globe2 className="size-3" />
                    )}
                    {group.visibility === "private" ? "Private" : "Public"}
                  </span>
                  <span className="text-border">·</span>
                  <span>
                    {group.memberCount} / {group.maxMembers} members
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {group.isMember && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/dashboard/scholar/sessions?group=${group.id}`}>
                    <CalendarPlus className="size-4" /> Schedule session
                  </Link>
                </Button>
              )}
              {canManage && (
                <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                  <Pencil className="size-4" /> Edit
                </Button>
              )}
              {isCreator && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-4" /> Delete
                </Button>
              )}
              {group.isMember && !isCreator && (
                <Button size="sm" variant="outline" onClick={() => setLeaveOpen(true)}>
                  <LogOut className="size-4" /> Leave
                </Button>
              )}
            </div>
          </div>

          <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {group.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>
              Created {formatDate(group.createdAt)} by{" "}
              <span className="font-medium text-foreground">
                {group.creator?.name ?? "unknown"}
              </span>
            </span>
            {group.isManager && <Badge variant="accent">You manage this group</Badge>}
            {!isCreator && (
              <ReportDialog
                targetType="group"
                targetId={group.id}
                targetLabel={`the group "${group.name}"`}
              />
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-4 text-muted-foreground" /> Members
                <Badge variant="secondary">{group.memberCount}</Badge>
              </CardTitle>
              <span className="text-xs text-muted-foreground">
                {group.maxMembers - group.memberCount} spot
                {group.maxMembers - group.memberCount === 1 ? "" : "s"} left
              </span>
            </CardHeader>
            <CardContent>
              {members.length > 0 ? (
                <ul className="divide-y">
                  {members.map((member) => (
                    <li key={member.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <Avatar className="size-9">
                        {member.image && <AvatarImage src={member.image} alt={member.name} />}
                        <AvatarFallback>{initials(member.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {member.name}
                          {member.id === user?.id && (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                              (you)
                            </span>
                          )}
                        </p>
                        {member.isManager && (
                          <p className="flex items-center gap-1 text-[11px] text-warning-foreground">
                            <Crown className="size-3" /> Manager
                          </p>
                        )}
                      </div>
                      {canManage && !member.isManager && member.id !== user?.id && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setRemoveTarget(member)}
                        >
                          <UserMinus className="size-3.5" /> Remove
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Member details are visible to group members only.
                </p>
              )}
            </CardContent>
          </Card>

          {canManage && (
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldAlert className="size-4 text-muted-foreground" /> Join requests
                  {pendingRequests.length > 0 && (
                    <Badge variant="warning">{pendingRequests.length}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {requestsQuery.isLoading ? (
                  <Skeleton className="h-20 w-full" />
                ) : pendingRequests.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No pending requests.{" "}
                    {group.visibility === "public"
                      ? "Public groups add members immediately, so requests only appear for private groups."
                      : "New requests will appear here for review."}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {pendingRequests.map((request) => (
                      <li
                        key={request.id}
                        className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-start"
                      >
                        <Avatar className="size-9">
                          {request.user?.image && (
                            <AvatarImage src={request.user.image} alt={request.user.name} />
                          )}
                          <AvatarFallback>{initials(request.user?.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{request.user?.name ?? "Scholar"}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {request.user?.email} · {timeAgo(request.createdAt)}
                          </p>
                          {request.message && (
                            <p className="mt-1.5 rounded-lg bg-muted/40 px-2.5 py-1.5 text-xs leading-relaxed">
                              {request.message}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button
                            size="sm"
                            disabled={busyRequestId === request.id}
                            onClick={() => respond.mutate({ requestId: request.id, action: "accept" })}
                          >
                            <Check className="size-3.5" /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyRequestId === request.id}
                            onClick={() => respond.mutate({ requestId: request.id, action: "reject" })}
                          >
                            <X className="size-3.5" /> Decline
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {group.isMember && (
            <>
              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarPlus className="size-4 text-muted-foreground" /> Group sessions
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/dashboard/scholar/sessions?group=${group.id}`}>View all</Link>
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {sessionsQuery.isLoading ? (
                    <Skeleton className="h-24 w-full" />
                  ) : sessionsQuery.data && sessionsQuery.data.items.length > 0 ? (
                    sessionsQuery.data.items.map((session) => (
                      <SessionCard key={session.id} session={session} />
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No sessions yet. Schedule one for this group and every member can join.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Library className="size-4 text-muted-foreground" /> Shared resources
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/dashboard/scholar/resources?group=${group.id}`}>View all</Link>
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {resourcesQuery.isLoading ? (
                    <Skeleton className="h-20 w-full" />
                  ) : resourcesQuery.data && resourcesQuery.data.items.length > 0 ? (
                    resourcesQuery.data.items.map((resource) => (
                      <ResourceCard key={resource.id} resource={resource} />
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nothing shared yet. Add notes, a PDF, or a useful link for the group.
                    </p>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Group details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Capacity</span>
                  <span className="tabular-nums">
                    {group.memberCount} / {group.maxMembers}
                  </span>
                </div>
                <Progress value={fill} className="h-2" />
              </div>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Subject</dt>
                  <dd className="font-medium">{group.subject}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Visibility</dt>
                  <dd className="font-medium capitalize">{group.visibility}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="font-medium">{formatDate(group.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Manager</dt>
                  <dd className="truncate font-medium">{group.creator?.name ?? "—"}</dd>
                </div>
              </dl>

              {group.isMember && (
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/dashboard/scholar/resources?group=${group.id}&create=1`}>
                    <Library className="size-4" /> Share a resource
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>

          <div className="rounded-xl border bg-muted/25 p-4 text-xs leading-relaxed text-muted-foreground">
            Managers can review join requests, remove members, and update the group. The group
            owner is the only person who can delete it.
          </div>
        </aside>
      </div>

      <GroupFormDialog open={editOpen} onOpenChange={setEditOpen} group={group} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete "${group.name}"?`}
        description="This permanently deletes the group, its join requests, and its shared resources. Sessions will be kept but detached from the group."
        confirmLabel="Delete group"
        onConfirm={async () => {
          await removeGroup.mutateAsync();
        }}
      />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title={`Leave "${group.name}"?`}
        description="You will lose access to the group workspace. You can request to join again later."
        confirmLabel="Leave group"
        onConfirm={async () => {
          await leave.mutateAsync();
        }}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title={`Remove ${removeTarget?.name ?? "this member"}?`}
        description="They will be removed from the group immediately and notified. They can request to join again."
        confirmLabel="Remove member"
        onConfirm={async () => {
          if (removeTarget) await removeMember.mutateAsync(removeTarget.id);
        }}
      />
    </div>
  );
}

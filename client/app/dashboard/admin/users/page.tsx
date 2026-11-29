"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Loader2,
  MoreHorizontal,
  RotateCcw,
  Search,
  SearchX,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE } from "@/lib/constants";
import { formatDate, timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { AdminUser, AdminUserDetail, UserStatus } from "@/types";

const ALL = "all";

interface UserTarget {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
}

function StatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant={status === "suspended" ? "destructive" : "success"} className="capitalize">
      {status === "suspended" ? (
        <ShieldAlert className="size-3" />
      ) : (
        <CheckCircle2 className="size-3" />
      )}
      {status}
    </Badge>
  );
}

function UserDetailDialog({
  userId,
  onOpenChange,
  onSuspend,
  onDelete,
  onReactivate,
  reactivating,
}: {
  userId: string | null;
  onOpenChange: (open: boolean) => void;
  onSuspend: (user: UserTarget) => void;
  onDelete: (user: UserTarget) => void;
  onReactivate: (user: UserTarget) => void;
  reactivating: boolean;
}) {
  const query = useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: () => apiGet<AdminUserDetail>(`/api/admin/users/${userId}`),
    enabled: Boolean(userId),
  });

  const detail = query.data;
  const profile = detail?.profile;
  const status = detail?.user.status ?? "active";

  const target: UserTarget | null = detail
    ? {
        id: detail.user.id,
        name: detail.user.name,
        email: detail.user.email ?? "",
        status,
      }
    : null;

  return (
    <Dialog open={Boolean(userId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Scholar details</DialogTitle>
          <DialogDescription>
            Review this scholar&apos;s profile, activity, and account standing.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : query.isError ? (
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load this scholar"
            description={errorMessage(query.error)}
            action={
              <Button variant="outline" onClick={() => query.refetch()}>
                Try again
              </Button>
            }
          />
        ) : detail && target ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar className="size-14">
                {detail.user.image && (
                  <AvatarImage src={detail.user.image} alt={detail.user.name} />
                )}
                <AvatarFallback>{initials(detail.user.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-semibold">{detail.user.name}</p>
                  <StatusBadge status={status} />
                </div>
                <p className="truncate text-sm text-muted-foreground">{detail.user.email}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Joined {detail.user.createdAt ? formatDate(new Date(detail.user.createdAt)) : "—"}
                  {detail.user.createdAt && ` · ${timeAgo(detail.user.createdAt)}`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { label: "Partners", value: detail.stats.partnerCount },
                { label: "Groups", value: detail.stats.groupCount },
                { label: "Sessions", value: detail.stats.sessionCount },
                { label: "Resources", value: detail.stats.resourceCount },
                { label: "Reports", value: detail.stats.reportsAgainst },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border bg-muted/30 p-2.5 text-center">
                  <p className="text-lg font-semibold tabular-nums">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-xl border p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <GraduationCap className="size-4 text-primary" /> Scholar profile
              </p>
              {profile ? (
                <div className="space-y-3 text-sm">
                  {profile.bio && <p className="text-muted-foreground">{profile.bio}</p>}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <DetailRow label="Institution" value={profile.institution || "—"} />
                    <DetailRow label="Education" value={profile.educationLevel || "—"} />
                    <DetailRow label="Department" value={profile.department || "—"} />
                    <DetailRow label="Preferred time" value={profile.preferredTime || "—"} />
                    <DetailRow label="Location" value={profile.location || "—"} />
                    <DetailRow
                      label="Visibility"
                      value={profile.visibility === "private" ? "Private" : "Public"}
                    />
                  </div>
                  {profile.subjects.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Subjects</p>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.subjects.map((subject) => (
                          <Badge key={subject} variant="outline">
                            {subject}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {profile.learningGoals && (
                    <DetailRow label="Learning goals" value={profile.learningGoals} />
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This scholar hasn&apos;t created a profile yet.
                </p>
              )}
            </div>
          </div>
        ) : null}

        {detail && target && (
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(target)}
            >
              <Trash2 className="size-4" /> Delete account
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              {status === "active" ? (
                <Button variant="destructive" onClick={() => onSuspend(target)}>
                  <UserX className="size-4" /> Suspend account
                </Button>
              ) : (
                <Button
                  variant="success"
                  disabled={reactivating}
                  onClick={() => onReactivate(target)}
                >
                  {reactivating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserCheck className="size-4" />
                  )}
                  Reactivate
                </Button>
              )}
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words">{value}</p>
    </div>
  );
}

function SuspendDialog({
  target,
  onOpenChange,
  onSubmit,
  loading,
}: {
  target: UserTarget | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (user: UserTarget, reason: string) => void;
  loading: boolean;
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (target) setReason("");
  }, [target]);

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !loading && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suspend {target?.name}?</DialogTitle>
          <DialogDescription>
            The scholar will be signed out immediately and blocked from signing in until an
            administrator reactivates the account. Their existing content stays in place.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="suspend-reason">Reason (optional)</Label>
          <Textarea
            id="suspend-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Explain the decision. This is included in the scholar's notification."
            rows={3}
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={loading || !target}
            onClick={() => target && onSubmit(target, reason)}
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <UserX className="size-4" />}
            Suspend account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<UserTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserTarget | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const filters = {
    q: debouncedSearch,
    status: status === ALL ? "" : status,
  };

  const query = useQuery({
    queryKey: ["admin", "users", filters, page],
    queryFn: () =>
      apiList<AdminUser>(`/api/admin/users${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`),
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: (input: { id: string; status: UserStatus; reason?: string }) =>
      apiSend(`/api/admin/users/${input.id}/status`, "PATCH", {
        status: input.status,
        reason: input.reason ?? "",
      }),
    onSuccess: (_data, input) => {
      toast.success(
        input.status === "suspended"
          ? "Scholar account suspended"
          : "Scholar account reactivated",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", input.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      setSuspendTarget(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiSend(`/api/admin/users/${id}?confirm=true`, "DELETE"),
    onSuccess: () => {
      toast.success("Scholar account deleted");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      setSelectedId(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const users = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || status !== ALL;

  function clearFilters() {
    setSearch("");
    setStatus(ALL);
    setPage(1);
  }

  function openSuspend(user: UserTarget) {
    setSelectedId(null);
    setSuspendTarget(user);
  }

  function openDelete(user: UserTarget) {
    setSelectedId(null);
    setDeleteTarget(user);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation"
        title="Scholars"
        description="Search every scholar account, inspect their profile and activity, and take moderation action when needed."
      />

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="admin-user-search" className="text-xs text-muted-foreground">
              Search scholars
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-user-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or email"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-48">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter by account status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="ghost" onClick={clearFilters} disabled={!hasFilters}>
            <RotateCcw className="size-4" /> Clear
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        {query.isLoading ? (
          "Loading scholars…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "scholar" : "scholars"}
            {hasFilters && " matching your filters"}
          </>
        )}
      </p>

      {query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load scholars"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : query.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : users.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : Users}
          title={hasFilters ? "No scholars match" : "No scholars yet"}
          description={
            hasFilters
              ? "Try a different name, email, or status filter."
              : "Registered scholars will appear here as they join the platform."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Scholar</TableHead>
                  <TableHead>Profile</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          {user.image && <AvatarImage src={user.image} alt={user.name} />}
                          <AvatarFallback>{initials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelectedId(user.id)}
                            className="truncate text-sm font-medium hover:text-primary hover:underline"
                          >
                            {user.name}
                          </button>
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[16rem]">
                      <p className="truncate text-sm">
                        {user.profile?.institution || "No institution"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.profile?.subjects?.length
                          ? user.profile.subjects.slice(0, 3).join(", ")
                          : user.profile?.educationLevel || "No profile yet"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={user.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(new Date(user.createdAt))}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`}>
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => setSelectedId(user.id)}>
                            <Users className="size-4" /> View details
                          </DropdownMenuItem>
                          {user.status === "active" ? (
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => openSuspend(user)}
                            >
                              <UserX className="size-4" /> Suspend
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() =>
                                statusMutation.mutate({ id: user.id, status: "active" })
                              }
                            >
                              <UserCheck className="size-4" /> Reactivate
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => openDelete(user)}
                          >
                            <Trash2 className="size-4" /> Delete account
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Pagination meta={meta} onPageChange={setPage} />

      <UserDetailDialog
        userId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
        onSuspend={openSuspend}
        onDelete={openDelete}
        onReactivate={(user) => statusMutation.mutate({ id: user.id, status: "active" })}
        reactivating={statusMutation.isPending}
      />

      <SuspendDialog
        target={suspendTarget}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
        onSubmit={(user, reason) =>
          statusMutation.mutate({ id: user.id, status: "suspended", reason })
        }
        loading={statusMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "this scholar"}?`}
        description="This permanently removes the account along with its profile, partner connections, group memberships, sessions, resources, and reports. This cannot be undone."
        confirmLabel="Delete account"
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          } catch {
            // The mutation surfaces the error through a toast.
          }
        }}
      />
    </div>
  );
}

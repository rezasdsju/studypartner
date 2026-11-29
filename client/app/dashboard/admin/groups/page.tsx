"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Eye,
  Globe,
  Lock,
  MoreHorizontal,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE, SUBJECTS } from "@/lib/constants";
import { formatDate, truncate } from "@/lib/format";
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
import type { AdminGroup, AdminGroupDetail } from "@/types";

const ALL = "all";

function GroupDetailDialog({
  groupId,
  onOpenChange,
  onDelete,
}: {
  groupId: string | null;
  onOpenChange: (open: boolean) => void;
  onDelete: (group: { id: string; name: string }) => void;
}) {
  const query = useQuery({
    queryKey: ["admin", "group", groupId],
    queryFn: () => apiGet<AdminGroupDetail>(`/api/admin/groups/${groupId}`),
    enabled: Boolean(groupId),
  });

  const group = query.data;

  return (
    <Dialog open={Boolean(groupId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Group details</DialogTitle>
          <DialogDescription>
            Inspect membership and content before taking moderation action.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : query.isError ? (
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load this group"
            description={errorMessage(query.error)}
            action={
              <Button variant="outline" onClick={() => query.refetch()}>
                Try again
              </Button>
            }
          />
        ) : group ? (
          <div className="space-y-5">
            {group.coverImage ? (
              <img
                src={group.coverImage}
                alt=""
                className="h-36 w-full rounded-xl border object-cover"
              />
            ) : (
              <div className="grid h-28 w-full place-items-center rounded-xl border bg-muted/40">
                <UsersRound className="size-8 text-muted-foreground" />
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-semibold">{group.name}</p>
                <Badge variant="outline">{group.subject}</Badge>
                <Badge variant={group.visibility === "private" ? "secondary" : "default"}>
                  {group.visibility === "private" ? (
                    <Lock className="size-3" />
                  ) : (
                    <Globe className="size-3" />
                  )}
                  {group.visibility}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {group.description || "No description provided."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Members", value: `${group.memberCount}/${group.maxMembers}` },
                { label: "Pending requests", value: group.pendingRequests },
                { label: "Created", value: formatDate(new Date(group.createdAt)) },
                { label: "Visibility", value: group.visibility },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border bg-muted/30 p-2.5">
                  <p className="text-sm font-semibold capitalize tabular-nums">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Created by
              </p>
              {group.creator ? (
                <div className="flex items-center gap-2.5">
                  <Avatar className="size-8">
                    {group.creator.image && (
                      <AvatarImage src={group.creator.image} alt={group.creator.name} />
                    )}
                    <AvatarFallback>{initials(group.creator.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{group.creator.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {group.creator.email}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Deleted account</p>
              )}
            </div>

            <div className="rounded-xl border p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Members ({group.members.length})
              </p>
              {group.members.length === 0 ? (
                <p className="text-sm text-muted-foreground">This group has no members.</p>
              ) : (
                <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {group.members.map((member) => (
                    <li key={member.id} className="flex items-center gap-2.5">
                      <Avatar className="size-8">
                        {member.image && <AvatarImage src={member.image} alt={member.name} />}
                        <AvatarFallback>{initials(member.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{member.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                      </div>
                      {member.isManager && <Badge variant="accent">Manager</Badge>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}

        {group && (
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete({ id: group.id, name: group.name })}
            >
              <Trash2 className="size-4" /> Delete group
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AdminGroupsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [visibility, setVisibility] = useState<string>(ALL);
  const [subject, setSubject] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, visibility, subject]);

  const filters = {
    q: debouncedSearch,
    visibility: visibility === ALL ? "" : visibility,
    subject: subject === ALL ? "" : subject,
  };

  const query = useQuery({
    queryKey: ["admin", "groups", filters, page],
    queryFn: () =>
      apiList<AdminGroup>(
        `/api/admin/groups${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiSend(`/api/admin/groups/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Study group deleted");
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      setSelectedId(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const groups = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || visibility !== ALL || subject !== ALL;

  function clearFilters() {
    setSearch("");
    setVisibility(ALL);
    setSubject(ALL);
    setPage(1);
  }

  function openDelete(group: { id: string; name: string }) {
    setSelectedId(null);
    setDeleteTarget(group);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation"
        title="Study groups"
        description="Review every study group on the platform, inspect membership, and remove groups that break the community guidelines."
      />

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="admin-group-search" className="text-xs text-muted-foreground">
              Search groups
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-group-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or description"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 lg:w-44">
            <Label className="text-xs text-muted-foreground">Visibility</Label>
            <Select value={visibility} onValueChange={setVisibility}>
              <SelectTrigger aria-label="Filter by visibility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All visibility</SelectItem>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="private">Private</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full space-y-1.5 lg:w-52">
            <Label className="text-xs text-muted-foreground">Subject</Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger aria-label="Filter by subject">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All subjects</SelectItem>
                {SUBJECTS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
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
          "Loading groups…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "group" : "groups"}
            {hasFilters && " matching your filters"}
          </>
        )}
      </p>

      {query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load groups"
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
      ) : groups.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : UsersRound}
          title={hasFilters ? "No groups match" : "No study groups yet"}
          description={
            hasFilters
              ? "Try another subject, visibility, or search term."
              : "Groups created by scholars will appear here."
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
                  <TableHead className="pl-4">Group</TableHead>
                  <TableHead>Creator</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="max-w-[18rem] pl-4">
                      <button
                        type="button"
                        onClick={() => setSelectedId(group.id)}
                        className="truncate text-left text-sm font-medium hover:text-primary hover:underline"
                      >
                        {group.name}
                      </button>
                      <p className="truncate text-xs text-muted-foreground">
                        {group.subject} · {truncate(group.description, 60) || "No description"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="truncate text-sm">{group.creator?.name ?? "Deleted user"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {group.creator?.email ?? "—"}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm tabular-nums">
                      {group.memberCount}/{group.maxMembers}
                    </TableCell>
                    <TableCell>
                      <Badge variant={group.visibility === "private" ? "secondary" : "default"}>
                        {group.visibility === "private" ? (
                          <Lock className="size-3" />
                        ) : (
                          <Globe className="size-3" />
                        )}
                        {group.visibility}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(new Date(group.createdAt))}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${group.name}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => setSelectedId(group.id)}>
                            <Eye className="size-4" /> View details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => openDelete({ id: group.id, name: group.name })}
                          >
                            <Trash2 className="size-4" /> Delete group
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

      <GroupDetailDialog
        groupId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
        onDelete={openDelete}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "this group"}?`}
        description="This permanently removes the group, its join requests, and its shared resources. Sessions linked to the group are detached. This cannot be undone."
        confirmLabel="Delete group"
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

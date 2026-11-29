"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarClock,
  MoreHorizontal,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import type { AdminSession, SessionStatus } from "@/types";

const ALL = "all";

const statusVariant: Record<SessionStatus, "default" | "success" | "destructive"> = {
  scheduled: "default",
  completed: "success",
  cancelled: "destructive",
};

export default function AdminSessionsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<AdminSession | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const filters = {
    q: debouncedSearch,
    status: status === ALL ? "" : status,
  };

  const query = useQuery({
    queryKey: ["admin", "sessions", filters, page],
    queryFn: () =>
      apiList<AdminSession>(
        `/api/admin/sessions${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiSend(`/api/admin/sessions/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Study session deleted");
      queryClient.invalidateQueries({ queryKey: ["admin", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const sessions = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || status !== ALL;

  function clearFilters() {
    setSearch("");
    setStatus(ALL);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation"
        title="Study sessions"
        description="Every scheduled, completed, and cancelled session across the platform. Remove sessions that violate community guidelines."
      />

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="admin-session-search" className="text-xs text-muted-foreground">
              Search sessions
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-session-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by session title"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-48">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter by session status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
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
          "Loading sessions…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "session" : "sessions"}
            {hasFilters && " matching your filters"}
          </>
        )}
      </p>

      {query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load sessions"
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
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : CalendarClock}
          title={hasFilters ? "No sessions match" : "No study sessions yet"}
          description={
            hasFilters
              ? "Try a different title or status filter."
              : "Sessions created by scholars will appear here."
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
                  <TableHead className="pl-4">Session</TableHead>
                  <TableHead>Organizer</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="max-w-[15rem] pl-4">
                      <p className="truncate text-sm font-medium">{session.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{session.subject}</p>
                    </TableCell>
                    <TableCell>
                      <p className="truncate text-sm">{session.organizer?.name ?? "Deleted user"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {session.organizer?.email ?? "—"}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      <p>{formatDate(session.date)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTime(session.startTime)} – {formatTime(session.endTime)} ·{" "}
                        <span className="capitalize">{session.meetingType}</span>
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[10rem] truncate text-sm text-muted-foreground">
                      {session.group?.name ?? "Independent"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <Users className="size-3.5" /> {session.participantCount}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[session.status]} className="capitalize">
                        {session.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${session.title}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setDeleteTarget(session)}
                          >
                            <Trash2 className="size-4" /> Delete session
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.title ?? "this session"}?`}
        description="This permanently removes the session and all of its invitations. Participants will lose access to the meeting details. This cannot be undone."
        confirmLabel="Delete session"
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

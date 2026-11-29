"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Flag,
  Library,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  User,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE } from "@/lib/constants";
import { timeAgo, truncate } from "@/lib/format";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { Report, ReportStatus, ReportTargetType } from "@/types";

const ALL = "all";

const statusVariant: Record<ReportStatus, "warning" | "default" | "success" | "secondary"> = {
  open: "warning",
  reviewed: "default",
  resolved: "success",
  dismissed: "secondary",
};

const targetMeta: Record<
  ReportTargetType,
  { label: string; icon: typeof User }
> = {
  user: { label: "Account", icon: User },
  group: { label: "Group", icon: UsersRound },
  resource: { label: "Resource", icon: Library },
  session: { label: "Session", icon: CalendarClock },
};

type ReportAction = "none" | "suspend_user" | "delete_content";

function ReviewDialog({
  report,
  onOpenChange,
  onSubmit,
  loading,
}: {
  report: Report | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: {
    id: string;
    status: ReportStatus;
    resolutionNote: string;
    action: ReportAction;
  }) => void;
  loading: boolean;
}) {
  const [status, setStatus] = useState<ReportStatus>("reviewed");
  const [note, setNote] = useState("");
  const [action, setAction] = useState<ReportAction>("none");

  useEffect(() => {
    if (report) {
      setStatus(report.status === "open" ? "reviewed" : report.status);
      setNote(report.resolutionNote);
      setAction("none");
    }
  }, [report]);

  const canDeleteContent = report?.targetType !== "user";

  return (
    <Dialog open={Boolean(report)} onOpenChange={(open) => !loading && onOpenChange(open)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Review report</DialogTitle>
          <DialogDescription>
            {report
              ? `${report.reason} · reported ${timeAgo(report.createdAt)}`
              : "Choose an outcome for this report."}
          </DialogDescription>
        </DialogHeader>

        {report && (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/30 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  {report.targetType}
                </Badge>
                <span className="font-medium">{report.targetLabel}</span>
                <Badge variant={statusVariant[report.status]} className="ml-auto capitalize">
                  {report.status}
                </Badge>
              </div>
              {report.details && (
                <p className="mt-2 text-sm text-muted-foreground">{report.details}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>Reported by {report.reporter?.name ?? "a deleted account"}</span>
                {report.targetOwner && <span>Owner: {report.targetOwner.name}</span>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-status">Outcome</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as ReportStatus)}>
                <SelectTrigger id="report-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open — needs more review</SelectItem>
                  <SelectItem value="reviewed">Reviewed — no action needed</SelectItem>
                  <SelectItem value="resolved">Resolved — action taken</SelectItem>
                  <SelectItem value="dismissed">Dismissed — not a violation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-action">Additional action</Label>
              <Select value={action} onValueChange={(value) => setAction(value as ReportAction)}>
                <SelectTrigger id="report-action">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No additional action</SelectItem>
                  <SelectItem value="suspend_user" disabled={!report.targetOwner}>
                    Suspend the reported account
                  </SelectItem>
                  <SelectItem value="delete_content" disabled={!canDeleteContent}>
                    Delete the reported {report.targetType}
                  </SelectItem>
                </SelectContent>
              </Select>
              {!canDeleteContent && (
                <p className="text-xs text-muted-foreground">
                  Account reports cannot delete content. Suspend the account instead.
                </p>
              )}
            </div>

            {action !== "none" && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                <p>
                  {action === "suspend_user"
                    ? "The account owner will be suspended immediately and signed out of every device."
                    : `The reported ${report.targetType} will be permanently deleted from the platform.`}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="report-note">Resolution note (optional)</Label>
              <Textarea
                id="report-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Summarize the decision. This is shared with the reporter."
                rows={3}
                maxLength={1000}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            disabled={loading || !report}
            onClick={() =>
              report &&
              onSubmit({
                id: report.id,
                status,
                resolutionNote: note,
                action,
              })
            }
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            Save review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<string>(ALL);
  const [targetType, setTargetType] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [reviewTarget, setReviewTarget] = useState<Report | null>(null);

  useEffect(() => {
    setPage(1);
  }, [status, targetType]);

  const filters = {
    status: status === ALL ? "" : status,
    targetType: targetType === ALL ? "" : targetType,
  };

  const query = useQuery({
    queryKey: ["admin", "reports", filters, page],
    queryFn: () =>
      apiList<Report>(`/api/admin/reports${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`),
    placeholderData: keepPreviousData,
  });

  const updateMutation = useMutation({
    mutationFn: (input: {
      id: string;
      status: ReportStatus;
      resolutionNote: string;
      action: ReportAction;
    }) =>
      apiSend(`/api/admin/reports/${input.id}`, "PATCH", {
        status: input.status,
        resolutionNote: input.resolutionNote,
        action: input.action,
      }),
    onSuccess: () => {
      toast.success("Report updated");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      setReviewTarget(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const reports = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = status !== ALL || targetType !== ALL;

  function clearFilters() {
    setStatus(ALL);
    setTargetType(ALL);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trust & safety"
        title="Moderation reports"
        description="Triage reports submitted by scholars. Record an outcome, suspend an account, or remove violating content."
      />

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="w-full space-y-1.5 sm:w-52">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter by report status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full space-y-1.5 sm:w-52">
            <Label className="text-xs text-muted-foreground">Reported item</Label>
            <Select value={targetType} onValueChange={setTargetType}>
              <SelectTrigger aria-label="Filter by reported item type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All item types</SelectItem>
                <SelectItem value="user">Accounts</SelectItem>
                <SelectItem value="group">Groups</SelectItem>
                <SelectItem value="resource">Resources</SelectItem>
                <SelectItem value="session">Sessions</SelectItem>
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
          "Loading reports…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "report" : "reports"}
            {hasFilters && " matching your filters"}
          </>
        )}
      </p>

      {query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load reports"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : query.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={hasFilters ? Flag : CheckCircle2}
          title={hasFilters ? "No reports match" : "The moderation queue is clear"}
          description={
            hasFilters
              ? "Try a different status or reported item type."
              : "No scholar has submitted a report yet. New reports will appear here."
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
        <div className="space-y-3">
          {reports.map((report) => {
            const target = targetMeta[report.targetType];
            const Icon = target.icon;
            return (
              <Card key={report.id}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusVariant[report.status]} className="capitalize">
                      {report.status}
                    </Badge>
                    <Badge variant="outline">
                      <Icon className="size-3" /> {target.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(report.createdAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto"
                      onClick={() => setReviewTarget(report)}
                    >
                      <ShieldCheck className="size-3.5" />
                      {report.status === "open" ? "Review" : "Update"}
                    </Button>
                  </div>

                  <div>
                    <p className="text-sm font-semibold">{report.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      Target: {report.targetLabel}
                    </p>
                  </div>

                  {report.details && (
                    <p className="text-sm text-muted-foreground">
                      {truncate(report.details, 260)}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Reported by {report.reporter?.name ?? "a deleted account"}</span>
                    {report.targetOwner && <span>Owner: {report.targetOwner.name}</span>}
                  </div>

                  {report.status !== "open" && report.resolutionNote && (
                    <div className="rounded-lg bg-muted/60 p-2.5 text-xs">
                      <span className="font-medium">Resolution: </span>
                      {report.resolutionNote}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />

      <ReviewDialog
        report={reviewTarget}
        onOpenChange={(open) => !open && setReviewTarget(null)}
        onSubmit={(input) => updateMutation.mutate(input)}
        loading={updateMutation.isPending}
      />
    </div>
  );
}

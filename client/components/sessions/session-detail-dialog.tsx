"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { formatDate, formatTime, timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ReportDialog } from "@/components/shared/report-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { StudySession } from "@/types";

const statusStyles = {
  scheduled: { label: "Scheduled", variant: "default" as const },
  completed: { label: "Completed", variant: "success" as const },
  cancelled: { label: "Cancelled", variant: "destructive" as const },
};

export function SessionDetailDialog({
  sessionId,
  open,
  onOpenChange,
  onEdit,
}: {
  sessionId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (session: StudySession) => void;
}) {
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => apiGet<StudySession>(`/api/study-sessions/${sessionId}`),
    enabled: open && Boolean(sessionId),
  });

  const session = query.data;

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
    void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    if (session?.group?.id) {
      void queryClient.invalidateQueries({ queryKey: ["sessions", "group", session.group.id] });
    }
  }

  const respond = useMutation({
    mutationFn: ({ invitationId, action }: { invitationId: string; action: "accept" | "decline" }) =>
      apiSend(`/api/study-sessions/${sessionId}/invitations/${invitationId}`, "PATCH", {
        action,
      }),
    onSuccess: (_data, variables) => {
      toast.success(variables.action === "accept" ? "You joined the session" : "Invitation declined");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const updateStatus = useMutation({
    mutationFn: (status: "completed" | "cancelled") =>
      apiSend(`/api/study-sessions/${sessionId}`, "PATCH", { status }),
    onSuccess: (_data, status) => {
      toast.success(status === "completed" ? "Session marked complete" : "Session cancelled");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: () => apiSend(`/api/study-sessions/${sessionId}`, "DELETE"),
    onSuccess: () => {
      toast.success("Session deleted");
      invalidate();
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const status = session ? statusStyles[session.status] : null;
  const isPast = session ? new Date(`${session.date}T${session.endTime}:00`).getTime() < Date.now() : false;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl">
          {query.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : query.isError || !session ? (
            <div className="space-y-4 py-6 text-center">
              <DialogTitle>Session unavailable</DialogTitle>
              <DialogDescription>
                {query.isError ? errorMessage(query.error) : "This session could not be found."}
              </DialogDescription>
              <Button variant="outline" onClick={() => query.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl">{session.title}</DialogTitle>
                  {status && <Badge variant={status.variant}>{status.label}</Badge>}
                  {session.myInvitation?.status === "pending" && (
                    <Badge variant="warning">Invitation pending</Badge>
                  )}
                </div>
                <DialogDescription>
                  {session.subject}
                  {session.group ? ` · ${session.group.name}` : ""}
                  {session.organizer ? ` · organised by ${session.organizer.name}` : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid gap-3 rounded-xl border bg-muted/25 p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <CalendarDays className="mt-0.5 size-4 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Date
                      </p>
                      <p className="text-sm">{formatDate(session.date)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock3 className="mt-0.5 size-4 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Time
                      </p>
                      <p className="text-sm">
                        {formatTime(session.startTime)} – {formatTime(session.endTime)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    {session.meetingType === "online" ? (
                      <Video className="mt-0.5 size-4 text-muted-foreground" />
                    ) : (
                      <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {session.meetingType === "online" ? "Online" : "Location"}
                      </p>
                      <p className="truncate text-sm">
                        {session.meetingType === "online"
                          ? session.meetingLink
                            ? "Video call"
                            : "Link not set"
                          : session.location || "Not set"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 size-4 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Participants
                      </p>
                      <p className="text-sm">{session.participants.length + 1}</p>
                    </div>
                  </div>
                </div>

                {session.description && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {session.description}
                  </p>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Who&apos;s coming
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border bg-background py-1 pl-1 pr-2.5 text-xs">
                      <Avatar className="size-5 text-[8px]">
                        {session.organizer?.image && (
                          <AvatarImage src={session.organizer.image} alt={session.organizer.name} />
                        )}
                        <AvatarFallback>{initials(session.organizer?.name)}</AvatarFallback>
                      </Avatar>
                      {session.organizer?.name ?? "Organizer"}
                      <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                        Host
                      </Badge>
                    </span>
                    {session.participants.map((participant) => (
                      <span
                        key={participant.id}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-background py-1 pl-1 pr-2.5 text-xs"
                      >
                        <Avatar className="size-5 text-[8px]">
                          {participant.image && (
                            <AvatarImage src={participant.image} alt={participant.name} />
                          )}
                          <AvatarFallback>{initials(participant.name)}</AvatarFallback>
                        </Avatar>
                        {participant.name}
                      </span>
                    ))}
                  </div>
                </div>

                {session.invitations.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Invitations
                    </p>
                    <ul className="space-y-1.5">
                      {session.invitations.map((invitation) => (
                        <li
                          key={invitation.id}
                          className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                        >
                          <span className="flex items-center gap-2">
                            <Avatar className="size-5 text-[8px]">
                              {invitation.invitee?.image && (
                                <AvatarImage
                                  src={invitation.invitee.image}
                                  alt={invitation.invitee.name}
                                />
                              )}
                              <AvatarFallback>{initials(invitation.invitee?.name)}</AvatarFallback>
                            </Avatar>
                            {invitation.invitee?.name ?? "Scholar"}
                          </span>
                          <Badge
                            variant={
                              invitation.status === "accepted"
                                ? "success"
                                : invitation.status === "declined"
                                  ? "destructive"
                                  : "warning"
                            }
                            className="capitalize"
                          >
                            {invitation.status}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {session.myInvitation?.status === "pending" && (
                  <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm">
                      {session.organizer?.name ?? "The organizer"} invited you to this session.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={respond.isPending}
                        onClick={() =>
                          respond.mutate({
                            invitationId: session.myInvitation!.id,
                            action: "accept",
                          })
                        }
                      >
                        <Check className="size-3.5" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={respond.isPending}
                        onClick={() =>
                          respond.mutate({
                            invitationId: session.myInvitation!.id,
                            action: "decline",
                          })
                        }
                      >
                        <X className="size-3.5" /> Decline
                      </Button>
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-muted-foreground">
                  Created {timeAgo(session.createdAt)}
                </p>
              </div>

              <Separator />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                {!session.isOrganizer && (
                  <ReportDialog
                    targetType="session"
                    targetId={session.id}
                    targetLabel={`the session "${session.title}"`}
                  />
                )}
                {session.isOrganizer && session.status === "scheduled" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus.mutate("cancelled")}
                      disabled={updateStatus.isPending}
                    >
                      <XCircle className="size-3.5" /> Cancel session
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus.mutate("completed")}
                      disabled={updateStatus.isPending}
                    >
                      <CheckCircle2 className="size-3.5" /> Mark complete
                    </Button>
                  </>
                )}
                {session.canManage && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteOpen(true)}
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit?.(session)}
                    >
                      <Pencil className="size-3.5" /> Edit
                    </Button>
                  </>
                )}
                {session.meetingType === "online" && session.meetingLink && !isPast && (
                  <Button asChild size="sm">
                    <a href={session.meetingLink} target="_blank" rel="noreferrer noopener">
                      <ExternalLink className="size-3.5" /> Join meeting
                    </a>
                  </Button>
                )}
                {session.myInvitation?.status === "accepted" && (
                  <Badge variant="success" className="self-center">
                    <UserCheck className="size-3" /> You&apos;re attending
                  </Badge>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this session?"
        description="The session and its invitations will be removed permanently. Participants will no longer see it."
        confirmLabel="Delete session"
        onConfirm={async () => {
          await remove.mutateAsync();
        }}
      />
    </>
  );
}

"use client";

import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  MapPin,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatTime } from "@/lib/format";
import type { StudySession } from "@/types";

const statusConfig = {
  scheduled: { label: "Scheduled", variant: "default" as const },
  completed: { label: "Completed", variant: "success" as const },
  cancelled: { label: "Cancelled", variant: "destructive" as const },
};

export function SessionCard({
  session,
  onView,
  actions,
}: {
  session: StudySession;
  onView?: () => void;
  actions?: React.ReactNode;
}) {
  const status = statusConfig[session.status];
  const date = new Date(`${session.date}T00:00:00`);

  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border bg-muted/30">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {Number.isNaN(date.getTime())
              ? "—"
              : date.toLocaleDateString(undefined, { month: "short" })}
          </span>
          <span className="text-lg font-semibold leading-none">
            {Number.isNaN(date.getTime()) ? "—" : date.getDate()}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <button
                type="button"
                onClick={onView}
                className="truncate text-left text-sm font-semibold hover:text-primary hover:underline"
              >
                {session.title}
              </button>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {session.subject}
                {session.group ? ` · ${session.group.name}` : ""}
                {session.organizer ? ` · by ${session.organizer.name}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={status.variant}>{status.label}</Badge>
              {session.myInvitation?.status === "pending" && (
                <Badge variant="warning">Invitation</Badge>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3.5" />
              {formatTime(session.startTime)} – {formatTime(session.endTime)}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" />
              {formatDate(session.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              {session.meetingType === "online" ? (
                <>
                  <Video className="size-3.5" /> Online
                </>
              ) : (
                <>
                  <MapPin className="size-3.5" /> {session.location || "In person"}
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" />
              {session.participants.length + 1} participant
              {session.participants.length + 1 === 1 ? "" : "s"}
            </span>
          </div>

          {session.status === "completed" && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="size-3.5" /> Session finished
            </p>
          )}
          {session.status === "cancelled" && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-destructive">
              <XCircle className="size-3.5" /> This session was cancelled
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
          {onView && (
            <Button size="sm" variant="outline" onClick={onView}>
              Details
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

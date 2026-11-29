"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarPlus,
  CalendarX2,
  Check,
  Clock3,
  Mail,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { SessionCard } from "@/components/sessions/session-card";
import { SessionDetailDialog } from "@/components/sessions/session-detail-dialog";
import { SessionFormDialog } from "@/components/sessions/session-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { StudySession } from "@/types";

const PAGE_SIZE = 10;

const tabs = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "invited", label: "Invitations" },
  { value: "organized", label: "Organised" },
] as const;

type TabValue = (typeof tabs)[number]["value"];

function SessionsList({
  scope,
  groupId,
  onCreate,
  onOpen,
}: {
  scope: TabValue;
  groupId?: string;
  onCreate: () => void;
  onOpen: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["sessions", scope, page, groupId ?? "all"],
    queryFn: () =>
      apiList<StudySession>(
        `/api/study-sessions${buildQuery({
          scope,
          page,
          limit: PAGE_SIZE,
          groupId,
        })}`,
      ),
  });

  const respond = useMutation({
    mutationFn: ({
      session,
      action,
    }: {
      session: StudySession;
      action: "accept" | "decline";
    }) =>
      apiSend(
        `/api/study-sessions/${session.id}/invitations/${session.myInvitation?.id}`,
        "PATCH",
        { action },
      ),
    onMutate: ({ session }) => setBusyId(session.id),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.action === "accept" ? "You joined the session" : "Invitation declined",
      );
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["session"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setBusyId(null),
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const sessions = query.data?.items ?? [];

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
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
    );
  }

  if (sessions.length === 0) {
    const copy: Record<TabValue, { title: string; description: string; icon: typeof Clock3 }> = {
      upcoming: {
        title: "No upcoming sessions",
        description: "Schedule a session with a partner or group and it will appear here.",
        icon: CalendarPlus,
      },
      past: {
        title: "No past sessions yet",
        description: "Completed and cancelled sessions are kept here for reference.",
        icon: CalendarX2,
      },
      invited: {
        title: "No pending invitations",
        description: "When a partner invites you to study, you can accept or decline it here.",
        icon: Mail,
      },
      organized: {
        title: "You haven't organised a session",
        description: "Create a session and invite your partners or attach it to a group.",
        icon: CalendarPlus,
      },
    };
    const info = copy[scope];
    return (
      <EmptyState
        icon={info.icon}
        title={info.title}
        description={info.description}
        action={
          scope === "invited" ? undefined : (
            <Button onClick={onCreate}>
              <CalendarPlus className="size-4" /> Schedule a session
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <SessionCard
          key={session.id}
          session={session}
          onView={() => onOpen(session.id)}
          actions={
            session.myInvitation?.status === "pending" ? (
              <>
                <Button
                  size="sm"
                  disabled={busyId === session.id}
                  onClick={() => respond.mutate({ session, action: "accept" })}
                >
                  <Check className="size-3.5" /> Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === session.id}
                  onClick={() => respond.mutate({ session, action: "decline" })}
                >
                  <X className="size-3.5" /> Decline
                </Button>
              </>
            ) : undefined
          }
        />
      ))}
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}

export function SessionsWorkspace({
  initialCreate = false,
  defaultGroupId,
  defaultInviteeId,
}: {
  initialCreate?: boolean;
  defaultGroupId?: string;
  defaultInviteeId?: string;
}) {
  const [tab, setTab] = useState<TabValue>("upcoming");
  const [groupFilter, setGroupFilter] = useState(defaultGroupId ?? "");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudySession | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const openedOnce = useRef(false);

  useEffect(() => {
    if (openedOnce.current) return;
    if (initialCreate || defaultInviteeId) {
      openedOnce.current = true;
      setFormOpen(true);
    }
  }, [initialCreate, defaultInviteeId]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Calendar"
        title="Study sessions"
        description="Plan real study time with partners and groups. Invitations, confirmations, and past sessions all live here."
        actions={
          <Button onClick={openCreate}>
            <CalendarPlus className="size-4" /> Schedule session
          </Button>
        }
      />

      {groupFilter && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
          <span className="text-muted-foreground">Filtered to one group.</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setGroupFilter("")}
          >
            Clear filter <X className="size-3" />
          </Button>
        </div>
      )}

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)}>
        <TabsList className="flex-wrap">
          {tabs.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((item) => (
          <TabsContent key={item.value} value={item.value}>
            <SessionsList
              scope={item.value}
              groupId={groupFilter || undefined}
              onCreate={openCreate}
              onOpen={setSelectedId}
            />
          </TabsContent>
        ))}
      </Tabs>

      <SessionFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        session={editing}
        defaultGroupId={groupFilter || undefined}
        defaultInviteeId={defaultInviteeId}
      />

      <SessionDetailDialog
        sessionId={selectedId}
        open={Boolean(selectedId)}
        onOpenChange={(open) => !open && setSelectedId(null)}
        onEdit={(session) => {
          setSelectedId(null);
          setEditing(session);
          setFormOpen(true);
        }}
      />
    </div>
  );
}

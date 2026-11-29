"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Inbox,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PartnerRequest } from "@/types";

const PAGE_SIZE = 10;

const statusStyles = {
  pending: { label: "Pending", variant: "warning" as const },
  accepted: { label: "Accepted", variant: "success" as const },
  rejected: { label: "Declined", variant: "destructive" as const },
  cancelled: { label: "Cancelled", variant: "secondary" as const },
};

function RequestCard({
  request,
  onAccept,
  onReject,
  onCancel,
  busy,
}: {
  request: PartnerRequest;
  onAccept?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  busy: boolean;
}) {
  const status = statusStyles[request.status];

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:p-5">
        <Avatar className="size-11">
          {request.otherUser?.image && (
            <AvatarImage src={request.otherUser.image} alt={request.otherUser.name} />
          )}
          <AvatarFallback>{initials(request.otherUser?.name)}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{request.otherUser?.name ?? "Scholar"}</p>
            <Badge variant={status.variant}>{status.label}</Badge>
            <span className="text-[11px] text-muted-foreground">{timeAgo(request.createdAt)}</span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {[request.otherUser?.profile?.educationLevel, request.otherUser?.profile?.institution]
              .filter(Boolean)
              .join(" · ") || "Scholar"}
          </p>
          <p className="mt-2 rounded-lg border bg-muted/25 px-3 py-2 text-sm leading-relaxed">
            {request.message || (
              <span className="italic text-muted-foreground">No note was included.</span>
            )}
          </p>
          {request.respondedAt && (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Responded {timeAgo(request.respondedAt)}
            </p>
          )}
        </div>

        {request.status === "pending" && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {request.direction === "incoming" ? (
              <>
                <Button size="sm" disabled={busy} onClick={onAccept}>
                  <Check className="size-3.5" /> Accept
                </Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={onReject}>
                  <X className="size-3.5" /> Decline
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" disabled={busy} onClick={onCancel}>
                Cancel request
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RequestsList({ direction }: { direction: "received" | "sent" }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["partner-requests", direction, page],
    queryFn: () =>
      apiList<PartnerRequest>(
        `/api/partner-requests/${direction}?page=${page}&limit=${PAGE_SIZE}`,
      ),
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "reject" | "cancel" }) =>
      action === "cancel"
        ? apiSend(`/api/partner-requests/${id}`, "DELETE")
        : apiSend(`/api/partner-requests/${id}/${action}`, "PATCH"),
    onMutate: ({ id }) => setBusyId(id),
    onSuccess: (_data, variables) => {
      const messages = {
        accept: "Request accepted — you have a new study partner",
        reject: "Request declined",
        cancel: "Request cancelled",
      } as const;
      toast.success(messages[variables.action]);
      void queryClient.invalidateQueries({ queryKey: ["partner-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["partners"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setBusyId(null),
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const requests = query.data?.items ?? [];

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load requests"
        description={errorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  if (requests.length === 0) {
    return direction === "received" ? (
      <EmptyState
        icon={Inbox}
        title="No incoming requests"
        description="When a scholar asks to study with you, their note will appear here."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/find-partners">
              <Search className="size-4" /> Browse scholars
            </Link>
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={Send}
        title="No sent requests"
        description="Requests you send to other scholars will be tracked here until they respond."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/find-partners">
              <Search className="size-4" /> Find a partner
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          busy={busyId === request.id}
          onAccept={() => respond.mutate({ id: request.id, action: "accept" })}
          onReject={() => respond.mutate({ id: request.id, action: "reject" })}
          onCancel={() => respond.mutate({ id: request.id, action: "cancel" })}
        />
      ))}
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}

export default function RequestsPage() {
  const [tab, setTab] = useState("received");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Connections"
        title="Partner requests"
        description="Every connection starts with a request. Accept the ones that fit your subjects and schedule, and keep your inbox tidy."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/find-partners">
              <Search className="size-4" /> Find partners
            </Link>
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="received">
            <ArrowDownLeft /> Received
          </TabsTrigger>
          <TabsTrigger value="sent">
            <ArrowUpRight /> Sent
          </TabsTrigger>
        </TabsList>
        <TabsContent value="received">
          <RequestsList direction="received" />
        </TabsContent>
        <TabsContent value="sent">
          <RequestsList direction="sent" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Bell,
  BellOff,
  CalendarClock,
  CheckCheck,
  Library,
  Mail,
  Trash2,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { NotificationItem } from "@/types";

const PAGE_SIZE = 15;

function iconFor(type: string) {
  if (type.startsWith("partner")) return UserPlus;
  if (type.startsWith("group")) return UsersRound;
  if (type.startsWith("session")) return CalendarClock;
  if (type.startsWith("resource")) return Library;
  if (type === "report_received") return Mail;
  if (type === "account_status") return AlertCircle;
  return Bell;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["notifications", "list", page],
    queryFn: () => apiList<NotificationItem>(`/api/notifications?page=${page}&limit=${PAGE_SIZE}`),
  });

  const unreadQuery = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => apiGet<{ unread: number }>("/api/notifications/unread-count"),
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  const markOne = useMutation({
    mutationFn: (id: string) => apiSend(`/api/notifications/${id}/read`, "PATCH"),
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const markAll = useMutation({
    mutationFn: () => apiSend("/api/notifications/read-all", "PATCH"),
    onSuccess: () => {
      toast.success("All notifications marked as read");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiSend(`/api/notifications/${id}`, "DELETE"),
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const notifications = query.data?.items ?? [];
  const unread = unreadQuery.data?.unread ?? meta.unread ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Partner requests, group updates, session changes, and new resources — in one place."
        actions={
          <Button
            variant="outline"
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending || unread === 0}
          >
            <CheckCheck className="size-4" /> Mark all read
          </Button>
        }
      />

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Bell className="size-4" />
        {unread > 0 ? (
          <span>
            <span className="font-semibold text-foreground">{unread}</span> unread
          </span>
        ) : (
          <span>You&apos;re all caught up.</span>
        )}
      </div>

      {query.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load notifications"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="No notifications yet"
          description="When someone requests to study with you, joins your group, or shares a resource, it will show up here."
        />
      ) : (
        <>
          <Card>
            <CardContent className="divide-y p-0">
              {notifications.map((notification) => {
                const Icon = iconFor(notification.type);
                const content = (
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl",
                        notification.read
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/10 text-primary",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={cn(
                            "text-sm",
                            notification.read ? "font-medium" : "font-semibold",
                          )}
                        >
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                            New
                          </Badge>
                        )}
                        <span className="text-[11px] text-muted-foreground">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        {notification.message}
                      </p>
                    </div>
                  </div>
                );

                return (
                  <div
                    key={notification.id}
                    className={cn(
                      "flex items-start gap-2 p-4 transition-colors",
                      !notification.read && "bg-primary/[0.03]",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      {notification.link ? (
                        <Link
                          href={notification.link}
                          onClick={() => {
                            if (!notification.read) markOne.mutate(notification.id);
                          }}
                          className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {!notification.read && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Mark as read"
                          onClick={() => markOne.mutate(notification.id)}
                        >
                          <CheckCheck className="size-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Delete notification"
                        onClick={() => remove.mutate(notification.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

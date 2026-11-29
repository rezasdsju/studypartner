"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Crown,
  Globe2,
  Lock,
  LogIn,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { initials } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";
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
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { Group } from "@/types";

export function GroupDetailDialog({
  groupId,
  open,
  onOpenChange,
}: {
  groupId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) setMessage("");
  }, [open]);

  const query = useQuery({
    queryKey: ["group", groupId],
    queryFn: () => apiGet<Group>(`/api/study-groups/${groupId}`),
    enabled: open && Boolean(groupId),
  });

  const joinMutation = useMutation({
    mutationFn: () =>
      apiSend<{ status: "joined" | "requested" }>(`/api/study-groups/${groupId}/join`, "POST", {
        message: message.trim(),
      }),
    onSuccess: (data) => {
      toast.success(data.status === "joined" ? "You joined the group" : "Join request sent", {
        description:
          data.status === "joined"
            ? "The group is now in your dashboard."
            : "The group manager will review your request.",
      });
      setMessage("");
      void queryClient.invalidateQueries({ queryKey: ["group", groupId] });
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const group = query.data;
  const isFull = group ? group.memberCount >= group.maxMembers : false;
  const pending = group?.hasPendingRequest || group?.joinRequest?.status === "pending";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {query.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : query.isError || !group ? (
          <div className="space-y-4 py-6 text-center">
            <DialogTitle className="text-lg">Group unavailable</DialogTitle>
            <DialogDescription>
              {query.isError ? errorMessage(query.error) : "This study group could not be found."}
            </DialogDescription>
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div className="relative -mx-5 -mt-5 h-28 overflow-hidden border-b bg-gradient-to-br from-primary/25 via-accent/60 to-secondary sm:-mx-6 sm:-mt-6">
              {group.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={group.coverImage}
                  alt={`${group.name} cover`}
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center">
                  <Users className="size-8 text-primary/50" />
                </div>
              )}
            </div>

            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-xl">{group.name}</DialogTitle>
                {group.isMember && <Badge variant="success">Joined</Badge>}
              </div>
              <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  {group.visibility === "private" ? (
                    <Lock className="size-3.5" />
                  ) : (
                    <Globe2 className="size-3.5" />
                  )}
                  {group.visibility === "private" ? "Private group" : "Public group"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" /> Created {formatDate(group.createdAt)}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">{group.subject}</Badge>
                <Badge variant="outline">{group.memberCount} members</Badge>
                {isFull && <Badge variant="warning">Full</Badge>}
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {group.description}
              </p>

              <div className="space-y-1.5 rounded-xl border bg-muted/25 p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Users className="size-3.5" /> Capacity
                  </span>
                  <span className="tabular-nums">
                    {group.memberCount} / {group.maxMembers}
                  </span>
                </div>
                <Progress
                  value={Math.min(100, Math.round((group.memberCount / group.maxMembers) * 100))}
                  className="h-2"
                />
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Avatar className="size-7 text-[10px]">
                  {group.creator?.image && (
                    <AvatarImage src={group.creator.image} alt={group.creator.name} />
                  )}
                  <AvatarFallback>{initials(group.creator?.name)}</AvatarFallback>
                </Avatar>
                <span className="text-muted-foreground">
                  Managed by{" "}
                  <span className="font-medium text-foreground">
                    {group.creator?.name ?? "an unknown scholar"}
                  </span>
                </span>
                <Crown className="size-3.5 text-warning" />
              </div>

              {group.members && group.members.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Members
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.members.slice(0, 12).map((member) => (
                      <span
                        key={member.id}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-background py-1 pl-1 pr-2.5 text-xs"
                      >
                        <Avatar className="size-5 text-[8px]">
                          {member.image && <AvatarImage src={member.image} alt={member.name} />}
                          <AvatarFallback>{initials(member.name)}</AvatarFallback>
                        </Avatar>
                        {member.name}
                        {member.isManager && <Crown className="size-3 text-warning" />}
                      </span>
                    ))}
                    {group.members.length > 12 && (
                      <span className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                        +{group.members.length - 12} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              {group.isMember && group.members?.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Members are only visible to people inside the group.
                </p>
              )}

              {!group.isMember && !pending && user && !isFull && group.visibility === "private" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="group-join-message"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Introduce yourself (optional)
                  </label>
                  <Textarea
                    id="group-join-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Share why you'd like to join and what you're studying."
                    rows={3}
                    maxLength={600}
                  />
                </div>
              )}
            </div>

            <Separator />

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {group.isMember ? (
                <Button asChild>
                  <Link href={`/dashboard/scholar/groups/${group.id}`}>
                    <UserCheck className="size-4" /> Open group workspace
                  </Link>
                </Button>
              ) : !user ? (
                <>
                  <Button variant="outline" asChild>
                    <Link href={`/sign-in?redirect=${encodeURIComponent("/study-groups")}`}>
                      <LogIn className="size-4" /> Sign in
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register">Create a free profile</Link>
                  </Button>
                </>
              ) : pending ? (
                <Button disabled variant="outline">
                  Request pending
                </Button>
              ) : isFull ? (
                <Button disabled variant="outline">
                  Group is full
                </Button>
              ) : (
                <Button
                  onClick={() => joinMutation.mutate()}
                  disabled={joinMutation.isPending}
                >
                  <Send className="size-4" />
                  {group.visibility === "private" ? "Request to join" : "Join group"}
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

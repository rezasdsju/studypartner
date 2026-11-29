"use client";

import { ArrowUpRight, Crown, Globe2, Lock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Group } from "@/types";

export function GroupCard({
  group,
  onView,
  actionLabel = "View group",
}: {
  group: Group;
  onView: () => void;
  actionLabel?: string;
}) {
  const fill = Math.min(100, Math.round((group.memberCount / Math.max(1, group.maxMembers)) * 100));

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative h-24 w-full overflow-hidden border-b bg-gradient-to-br from-primary/20 via-accent/50 to-secondary">
        {group.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={group.coverImage}
            alt={`${group.name} cover`}
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="grid size-full place-items-center">
            <Users className="size-7 text-primary/50" />
          </div>
        )}
        <div className="absolute right-3 top-3 flex gap-1.5">
          <Badge variant="outline" className="border-border/60 bg-background/85 backdrop-blur">
            {group.visibility === "private" ? (
              <>
                <Lock /> Private
              </>
            ) : (
              <>
                <Globe2 /> Public
              </>
            )}
          </Badge>
          {group.isMember && <Badge variant="success">Joined</Badge>}
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold">{group.name}</h3>
          <Badge variant="secondary" className="shrink-0">
            {group.subject}
          </Badge>
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-muted-foreground">
          {group.description}
        </p>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="size-3.5" />
              {group.memberCount} / {group.maxMembers} members
            </span>
            <span className="tabular-nums">{fill}% full</span>
          </div>
          <Progress value={fill} className="h-1.5" />
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <Crown className="size-3.5 shrink-0 text-warning" />
            <span className="truncate">{group.creator?.name ?? "Unknown creator"}</span>
          </span>
          <Button size="sm" variant="outline" onClick={onView}>
            {actionLabel} <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

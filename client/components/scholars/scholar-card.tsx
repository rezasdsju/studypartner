"use client";

import { ArrowUpRight, Building2, CalendarDays, MapPin } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { initials } from "@/lib/utils";
import type { ScholarListItem } from "@/types";

export function ScholarCard({
  scholar,
  onView,
}: {
  scholar: ScholarListItem;
  onView: () => void;
}) {
  const profile = scholar.profile;
  const subjects = profile?.subjects ?? [];

  return (
    <Card className="flex flex-col transition-shadow hover:shadow-md">
      <CardContent className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3">
          <Avatar className="size-12 text-sm">
            {scholar.image && <AvatarImage src={scholar.image} alt={scholar.name} />}
            <AvatarFallback>{initials(scholar.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate text-base font-semibold leading-tight">{scholar.name}</h3>
              {scholar.relationship.isPartner && (
                <Badge variant="success" className="shrink-0">
                  Partner
                </Badge>
              )}
              {!scholar.relationship.isPartner && scholar.relationship.outgoingPendingId && (
                <Badge variant="warning" className="shrink-0">
                  Sent
                </Badge>
              )}
              {!scholar.relationship.isPartner && scholar.relationship.incomingPendingId && (
                <Badge variant="accent" className="shrink-0">
                  New
                </Badge>
              )}
            </div>
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <Building2 className="size-3.5 shrink-0" />
              {profile?.institution || "Independent scholar"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              {profile?.educationLevel || "Education not specified"}
              {profile?.location ? ` · ${profile.location}` : ""}
            </p>
          </div>
        </div>

        <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed text-muted-foreground">
          {profile?.bio || "This scholar is still filling in their profile."}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {subjects.slice(0, 3).map((subject) => (
            <Badge key={subject} variant="secondary">
              {subject}
            </Badge>
          ))}
          {subjects.length > 3 && (
            <Badge variant="outline">+{subjects.length - 3} more</Badge>
          )}
          {subjects.length === 0 && <Badge variant="outline">No subjects yet</Badge>}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {profile?.availableDays && profile.availableDays.length > 0
              ? `${profile.availableDays.length} day${profile.availableDays.length === 1 ? "" : "s"} free`
              : "Availability not set"}
          </span>
          <Button size="sm" variant="outline" onClick={onView}>
            View profile <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

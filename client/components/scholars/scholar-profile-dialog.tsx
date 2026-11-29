"use client";

import {
  BookOpen,
  Building2,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  Sparkles,
  Target,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { initials } from "@/lib/utils";
import type { ScholarListItem } from "@/types";

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-sm leading-snug">{value}</p>
      </div>
    </div>
  );
}

export function ScholarProfileDialog({
  scholar,
  open,
  onOpenChange,
  footer,
}: {
  scholar: ScholarListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  footer?: React.ReactNode;
}) {
  const profile = scholar?.profile;
  const name = scholar?.name ?? "Scholar";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="gap-0">
          <div className="flex items-start gap-4">
            <Avatar className="size-14 text-base">
              {scholar?.image && <AvatarImage src={scholar.image} alt={name} />}
              <AvatarFallback>{initials(name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 pr-6">
              <DialogTitle className="truncate text-xl">{name}</DialogTitle>
              <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                {profile?.institution ? (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="size-3.5" /> {profile.institution}
                  </span>
                ) : (
                  <span>Independent scholar</span>
                )}
                {profile?.educationLevel && (
                  <>
                    <span className="text-border">·</span>
                    <span>{profile.educationLevel}</span>
                  </>
                )}
              </DialogDescription>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {scholar?.relationship.isPartner && <Badge variant="success">Study partner</Badge>}
                {scholar?.relationship.outgoingPendingId && (
                  <Badge variant="warning">Request sent</Badge>
                )}
                {scholar?.relationship.incomingPendingId && (
                  <Badge variant="accent">Wants to connect</Badge>
                )}
                {profile?.visibility === "private" && <Badge variant="outline">Private profile</Badge>}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {profile?.bio || "This scholar has not written a bio yet."}
          </p>

          <div className="grid gap-4 rounded-xl border bg-muted/25 p-4 sm:grid-cols-2">
            <DetailRow icon={GraduationCap} label="Education" value={profile?.educationLevel} />
            <DetailRow icon={BookOpen} label="Department" value={profile?.department} />
            <DetailRow icon={MapPin} label="Location" value={profile?.location} />
            <DetailRow icon={Clock3} label="Prefers to study" value={profile?.preferredTime} />
            <DetailRow
              icon={CalendarDays}
              label="Available"
              value={profile?.availableDays?.join(", ")}
            />
            <DetailRow icon={Building2} label="Institution" value={profile?.institution} />
          </div>

          {profile?.subjects && profile.subjects.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-3.5" /> Subjects
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profile.subjects.map((subject) => (
                  <Badge key={subject} variant="secondary">
                    {subject}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile?.studyMethods && profile.studyMethods.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Study style
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profile.studyMethods.map((method) => (
                  <Badge key={method} variant="outline">
                    {method}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile?.learningGoals && (
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Target className="size-3.5" /> Learning goals
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">{profile.learningGoals}</p>
            </div>
          )}
        </div>

        {footer && (
          <>
            <Separator />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

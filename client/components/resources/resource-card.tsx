"use client";

import { ExternalLink, FileText, Link2, StickyNote, Trash2 } from "lucide-react";
import { RESOURCE_TYPE_LABELS } from "@/lib/constants";
import { formatShortDate } from "@/lib/format";
import { ReportDialog } from "@/components/shared/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Resource } from "@/types";

const iconByType = {
  pdf: FileText,
  document: FileText,
  link: Link2,
  notes: StickyNote,
} as const;

export function ResourceCard({
  resource,
  onDelete,
}: {
  resource: Resource;
  onDelete?: () => void;
}) {
  const Icon = iconByType[resource.type] ?? FileText;

  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{resource.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {resource.subject}
                {resource.group ? ` · ${resource.group.name}` : ""}
                {resource.uploader ? ` · ${resource.uploader.name}` : ""}
                {resource.createdAt ? ` · ${formatShortDate(resource.createdAt)}` : ""}
              </p>
            </div>
            <Badge variant="secondary">{RESOURCE_TYPE_LABELS[resource.type] ?? resource.type}</Badge>
          </div>

          {resource.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {resource.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <a href={resource.url} target="_blank" rel="noreferrer noopener">
                <ExternalLink className="size-3.5" /> Open resource
              </a>
            </Button>
            {onDelete && resource.canDelete && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="size-3.5" /> Delete
              </Button>
            )}
            {!resource.isOwner && (
              <ReportDialog
                targetType="resource"
                targetId={resource.id}
                targetLabel={`the resource "${resource.title}"`}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

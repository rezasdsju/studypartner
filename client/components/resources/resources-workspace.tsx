"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Library,
  RotateCcw,
  Search,
  SearchX,
  Share2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE, RESOURCE_TYPES, SUBJECTS } from "@/lib/constants";
import { ResourceCard } from "@/components/resources/resource-card";
import { ResourceFormDialog } from "@/components/resources/resource-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { Resource } from "@/types";

const ALL = "all";

export function ResourcesWorkspace({
  initialCreate = false,
  defaultGroupId,
}: {
  initialCreate?: boolean;
  defaultGroupId?: string;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [subject, setSubject] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [mine, setMine] = useState(false);
  const [groupFilter, setGroupFilter] = useState(defaultGroupId ?? "");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const firstDebounce = useRef(true);
  const openedOnce = useRef(false);

  useEffect(() => {
    if (initialCreate && !openedOnce.current) {
      openedOnce.current = true;
      setFormOpen(true);
    }
  }, [initialCreate]);

  useEffect(() => {
    if (firstDebounce.current) {
      firstDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const filters = {
    q: debouncedSearch,
    subject: subject === ALL ? "" : subject,
    type: type === ALL ? "" : type,
    groupId: groupFilter,
    mine: mine ? "true" : "",
  };

  const query = useQuery({
    queryKey: ["resources", filters, page],
    queryFn: () =>
      apiList<Resource>(`/api/resources${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`),
    placeholderData: (previous) => previous,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiSend(`/api/resources/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Resource deleted");
      void queryClient.invalidateQueries({ queryKey: ["resources"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const resources = query.data?.items ?? [];
  const hasFilters =
    Boolean(debouncedSearch) || subject !== ALL || type !== ALL || mine || Boolean(groupFilter);

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setSubject(ALL);
    setType(ALL);
    setMine(false);
    setGroupFilter("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Library"
        title="Shared resources"
        description="Notes, PDFs, and links organised by subject. Share with a group or keep a resource to yourself."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Share2 className="size-4" /> Share resource
          </Button>
        }
      />

      {groupFilter && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
          <span className="text-muted-foreground">Showing resources for one group.</span>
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

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <label htmlFor="resource-search" className="text-xs font-medium text-muted-foreground">
                Search resources
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="resource-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by title"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Subject</label>
              <Select
                value={subject}
                onValueChange={(value) => {
                  setSubject(value);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by subject">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All subjects</SelectItem>
                  {SUBJECTS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <Select
                value={type}
                onValueChange={(value) => {
                  setType(value);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All types</SelectItem>
                  {RESOURCE_TYPES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-medium text-muted-foreground">
                <Switch
                  checked={mine}
                  onCheckedChange={(checked) => {
                    setMine(checked);
                    setPage(1);
                  }}
                  aria-label="Only my uploads"
                />
                Only my uploads
              </label>
              <Button
                variant="ghost"
                size="icon"
                onClick={resetFilters}
                disabled={!hasFilters}
                aria-label="Clear filters"
              >
                <RotateCcw className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {query.isLoading ? (
            "Loading resources…"
          ) : (
            <>
              <span className="font-semibold text-foreground">{meta.total}</span>{" "}
              {meta.total === 1 ? "resource" : "resources"}
            </>
          )}
        </p>
      </div>

      {query.isLoading ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load resources"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : Library}
          title={hasFilters ? "No resources match those filters" : "The library is empty"}
          description={
            hasFilters
              ? "Try another subject or type, or clear the filters to see everything shared with you."
              : "Share a PDF, a set of notes, or a useful link. Group resources are visible to every member."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setFormOpen(true)}>
                <Share2 className="size-4" /> Share the first resource
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {resources.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              onDelete={() => setDeleteTarget(resource)}
            />
          ))}
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />

      <ResourceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultGroupId={groupFilter || undefined}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title ?? "this resource"}"?`}
        description="The resource will be removed from the library for everyone it was shared with. The original file is not affected."
        confirmLabel="Delete resource"
        onConfirm={async () => {
          if (deleteTarget) await remove.mutateAsync(deleteTarget.id);
        }}
      />
    </div>
  );
}

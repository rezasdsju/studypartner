"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ExternalLink,
  Library,
  MoreHorizontal,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE, RESOURCE_TYPES, RESOURCE_TYPE_LABELS, SUBJECTS } from "@/lib/constants";
import { formatDate, truncate } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminResource } from "@/types";

const ALL = "all";

export default function AdminResourcesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [subject, setSubject] = useState<string>(ALL);
  const [type, setType] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<AdminResource | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, subject, type]);

  const filters = {
    q: debouncedSearch,
    subject: subject === ALL ? "" : subject,
    type: type === ALL ? "" : type,
  };

  const query = useQuery({
    queryKey: ["admin", "resources", filters, page],
    queryFn: () =>
      apiList<AdminResource>(
        `/api/admin/resources${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiSend(`/api/admin/resources/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Resource deleted");
      queryClient.invalidateQueries({ queryKey: ["admin", "resources"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const resources = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || subject !== ALL || type !== ALL;

  function clearFilters() {
    setSearch("");
    setSubject(ALL);
    setType(ALL);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation"
        title="Shared resources"
        description="Every file and link shared across the platform. Open a resource to inspect it or remove content that breaks the guidelines."
      />

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="admin-resource-search" className="text-xs text-muted-foreground">
              Search resources
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-resource-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 lg:w-52">
            <Label className="text-xs text-muted-foreground">Subject</Label>
            <Select value={subject} onValueChange={setSubject}>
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
          <div className="w-full space-y-1.5 lg:w-40">
            <Label className="text-xs text-muted-foreground">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Filter by resource type">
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
          <Button variant="ghost" onClick={clearFilters} disabled={!hasFilters}>
            <RotateCcw className="size-4" /> Clear
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        {query.isLoading ? (
          "Loading resources…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "resource" : "resources"}
            {hasFilters && " matching your filters"}
          </>
        )}
      </p>

      {query.isError ? (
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
      ) : query.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : resources.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : Library}
          title={hasFilters ? "No resources match" : "No resources yet"}
          description={
            hasFilters
              ? "Try a different title, subject, or resource type."
              : "Files and links shared by scholars will appear here."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Resource</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Uploader</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Shared</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resources.map((resource) => (
                  <TableRow key={resource.id}>
                    <TableCell className="max-w-[18rem] pl-4">
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-sm font-medium hover:text-primary hover:underline"
                      >
                        {resource.title}
                      </a>
                      <p className="truncate text-xs text-muted-foreground">
                        {truncate(resource.description, 70) || "No description"}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{resource.subject}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {RESOURCE_TYPE_LABELS[resource.type] ?? resource.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="truncate text-sm">{resource.uploader?.name ?? "Deleted user"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {resource.uploader?.email ?? "—"}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[10rem] truncate text-sm text-muted-foreground">
                      {resource.group?.name ?? "Independent"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(new Date(resource.createdAt))}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${resource.title}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem asChild>
                            <a href={resource.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-4" /> Open resource
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setDeleteTarget(resource)}
                          >
                            <Trash2 className="size-4" /> Delete resource
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Pagination meta={meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.title ?? "this resource"}?`}
        description="This permanently removes the resource from the platform and from any group it was shared with. The underlying file or link is not deleted from its external host."
        confirmLabel="Delete resource"
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          } catch {
            // The mutation surfaces the error through a toast.
          }
        }}
      />
    </div>
  );
}

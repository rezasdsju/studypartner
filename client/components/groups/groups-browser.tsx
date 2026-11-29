"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, Plus, RotateCcw, Search, SearchX } from "lucide-react";
import { apiList, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE, SUBJECTS } from "@/lib/constants";
import { useCurrentUser } from "@/hooks/use-current-user";
import { GroupCard } from "@/components/groups/group-card";
import { GroupDetailDialog } from "@/components/groups/group-detail-dialog";
import { EmptyState } from "@/components/shared/empty-state";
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
import type { Group } from "@/types";

const ALL = "all";

export function GroupsBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useCurrentUser();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [subject, setSubject] = useState(searchParams.get("subject") ?? ALL);
  const [page, setPage] = useState(() => {
    const value = Number(searchParams.get("page"));
    return Number.isFinite(value) && value > 0 ? value : 1;
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const firstDebounce = useRef(true);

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
  };

  useEffect(() => {
    const query = buildQuery({ ...filters, page: page > 1 ? page : "" });
    const next = `/study-groups${query}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) router.replace(next, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, subject, page, router]);

  const query = useQuery({
    queryKey: ["groups", filters, page],
    queryFn: () =>
      apiList<Group>(`/api/study-groups${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`),
    placeholderData: keepPreviousData,
  });

  const groups = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || subject !== ALL;

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setSubject(ALL);
    setPage(1);
  }

  return (
    <>
      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:p-5">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="group-search" className="text-xs font-medium text-muted-foreground">
              Search groups
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="group-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, subject, or description"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-56">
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
          <Button
            variant="ghost"
            onClick={resetFilters}
            disabled={!hasFilters}
            className="sm:mb-0"
          >
            <RotateCcw className="size-4" /> Clear
          </Button>
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {query.isLoading ? (
            "Loading study groups…"
          ) : (
            <>
              <span className="font-semibold text-foreground">{meta.total}</span>{" "}
              {meta.total === 1 ? "group" : "groups"} open to join
            </>
          )}
        </p>
        <Button asChild size="sm" variant="outline">
          <Link href={user ? "/dashboard/scholar/groups" : "/register"}>
            <Plus className="size-4" /> {user ? "Create a group" : "Start your own group"}
          </Link>
        </Button>
      </div>

      {query.isLoading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          className="mt-4"
          icon={AlertCircle}
          title="We couldn't load study groups"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : groups.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={SearchX}
          title="No groups here yet"
          description={
            hasFilters
              ? "No study groups match your filters. Try a different subject or clear the search."
              : "Be the first to start a study group for your subject and invite others in."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button asChild>
                <Link href={user ? "/dashboard/scholar/groups" : "/register"}>
                  Create a study group
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} onView={() => setSelectedId(group.id)} />
          ))}
        </div>
      )}

      <div className="mt-6">
        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      <GroupDetailDialog
        groupId={selectedId}
        open={Boolean(selectedId)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </>
  );
}

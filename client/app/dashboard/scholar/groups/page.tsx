"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Compass,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  UsersRound,
} from "lucide-react";
import { apiList, buildQuery, errorMessage } from "@/lib/api";
import { PAGE_SIZE, SUBJECTS } from "@/lib/constants";
import { GroupCard } from "@/components/groups/group-card";
import { GroupDetailDialog } from "@/components/groups/group-detail-dialog";
import { GroupFormDialog } from "@/components/groups/group-form-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Group } from "@/types";

const ALL = "all";

function MyGroups({ active, onCreate }: { active: boolean; onCreate: () => void }) {
  const router = useRouter();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["groups", "mine", page],
    queryFn: () => apiList<Group>(`/api/study-groups?mine=true&page=${page}&limit=12`),
    enabled: active,
  });

  const meta = query.data?.meta ?? { page: 1, limit: 12, total: 0, totalPages: 1 };
  const groups = query.data?.items ?? [];

  if (query.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-72 rounded-xl" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load your groups"
        description={errorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={UsersRound}
        title="You haven't joined a group yet"
        description="Create a group for a subject you're working through, or discover a public group that already fits."
        action={
          <Button onClick={onCreate}>
            <Plus className="size-4" /> Create a group
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            actionLabel="Open group"
            onView={() => router.push(`/dashboard/scholar/groups/${group.id}`)}
          />
        ))}
      </div>
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}

function DiscoverGroups({ active }: { active: boolean }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [subject, setSubject] = useState(ALL);
  const [page, setPage] = useState(1);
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

  const filters = { q: debouncedSearch, subject: subject === ALL ? "" : subject };

  const query = useQuery({
    queryKey: ["groups", "discover", filters, page],
    queryFn: () =>
      apiList<Group>(`/api/study-groups${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`),
    placeholderData: keepPreviousData,
    enabled: active,
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const groups = query.data?.items ?? [];
  const hasFilters = Boolean(debouncedSearch) || subject !== ALL;

  return (
    <div className="space-y-4">
      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="discover-groups" className="text-xs font-medium text-muted-foreground">
              Search groups
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="discover-groups"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, subject, or description"
                className="pl-9"
              />
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-52">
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
            disabled={!hasFilters}
            onClick={() => {
              setSearch("");
              setDebouncedSearch("");
              setSubject(ALL);
              setPage(1);
            }}
          >
            <RotateCcw className="size-4" /> Clear
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        {query.isLoading ? (
          "Searching groups…"
        ) : (
          <>
            <span className="font-semibold text-foreground">{meta.total}</span> public{" "}
            {meta.total === 1 ? "group" : "groups"}
          </>
        )}
      </p>

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load groups"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No groups found"
          description={
            hasFilters
              ? "Try another subject or clear the search to see every public group."
              : "There are no public groups yet. Create the first one for your subject."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setSubject(ALL);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} onView={() => setSelectedId(group.id)} />
          ))}
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />

      <GroupDetailDialog
        groupId={selectedId}
        open={Boolean(selectedId)}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}

export default function ScholarGroupsPage() {
  const [tab, setTab] = useState("mine");
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Collaboration"
        title="Study groups"
        description="Small, subject-focused spaces with clear membership. Open a group to see members, requests, sessions, and shared resources."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" /> Create group
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="mine">
            <UsersRound /> My groups
          </TabsTrigger>
          <TabsTrigger value="discover">
            <Compass /> Discover
          </TabsTrigger>
        </TabsList>
        <TabsContent value="mine">
          <MyGroups active={tab === "mine"} onCreate={() => setCreateOpen(true)} />
        </TabsContent>
        <TabsContent value="discover">
          <DiscoverGroups active={tab === "discover"} />
        </TabsContent>
      </Tabs>

      <GroupFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

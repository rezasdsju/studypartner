"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { apiList, buildQuery, errorMessage } from "@/lib/api";
import { AVAILABLE_DAYS, EDUCATION_LEVELS, SUBJECTS } from "@/lib/constants";
import { initials } from "@/lib/utils";
import { PartnerRequestDialog } from "@/components/partners/partner-request-dialog";
import { ScholarCard } from "@/components/scholars/scholar-card";
import { ScholarProfileDialog } from "@/components/scholars/scholar-profile-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import type { ScholarListItem } from "@/types";

const ALL = "all";
const PAGE_SIZE = 9;

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  allLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FindPartners() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [subject, setSubject] = useState(ALL);
  const [educationLevel, setEducationLevel] = useState(ALL);
  const [availability, setAvailability] = useState(ALL);
  const [page, setPage] = useState(1);
  const [profileTarget, setProfileTarget] = useState<ScholarListItem | null>(null);
  const [requestTarget, setRequestTarget] = useState<ScholarListItem | null>(null);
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
    educationLevel: educationLevel === ALL ? "" : educationLevel,
    availability: availability === ALL ? "" : availability,
  };

  const suggestions = useQuery({
    queryKey: ["scholars", "suggestions"],
    queryFn: () => apiList<ScholarListItem>("/api/scholars/suggestions?limit=6"),
  });

  const scholars = useQuery({
    queryKey: ["scholars", "browse", filters, page],
    queryFn: () =>
      apiList<ScholarListItem>(
        `/api/scholars${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  });

  const meta = scholars.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters =
    Boolean(debouncedSearch) || subject !== ALL || educationLevel !== ALL || availability !== ALL;

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setSubject(ALL);
    setEducationLevel(ALL);
    setAvailability(ALL);
    setPage(1);
  }

  function openRequest(scholar: ScholarListItem) {
    setProfileTarget(null);
    setRequestTarget(scholar);
  }

  function footerFor(scholar: ScholarListItem) {
    if (scholar.relationship.isPartner) {
      return (
        <Button disabled variant="outline">
          Already study partners
        </Button>
      );
    }
    if (scholar.relationship.outgoingPendingId) {
      return (
        <Button disabled variant="outline">
          Request pending
        </Button>
      );
    }
    if (scholar.relationship.incomingPendingId) {
      return (
        <Button asChild>
          <Link href="/dashboard/scholar/requests">Respond to their request</Link>
        </Button>
      );
    }
    return (
      <Button onClick={() => openRequest(scholar)}>
        <UserPlus className="size-4" /> Send partner request
      </Button>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Partner matching"
        title="Find study partners"
        description="Recommendations are based on your subjects, study style, level, and availability. The more complete your profile, the better the matches."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/profile">
              Update my profile <ArrowRight className="size-4" />
            </Link>
          </Button>
        }
      />

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" /> Recommended for you
          </h2>
          <span className="text-xs text-muted-foreground">Top matches from your profile</span>
        </div>

        {suggestions.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : suggestions.isError ? (
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load suggestions"
            description={errorMessage(suggestions.error)}
            action={
              <Button variant="outline" onClick={() => suggestions.refetch()}>
                Try again
              </Button>
            }
            className="py-8"
          />
        ) : suggestions.data && suggestions.data.items.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {suggestions.data.items.map((scholar) => (
              <Card key={scholar.id} className="transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-11">
                      {scholar.image && <AvatarImage src={scholar.image} alt={scholar.name} />}
                      <AvatarFallback>{initials(scholar.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setProfileTarget(scholar)}
                        className="truncate text-sm font-semibold hover:text-primary hover:underline"
                      >
                        {scholar.name}
                      </button>
                      <p className="truncate text-xs text-muted-foreground">
                        {[scholar.profile?.educationLevel, scholar.profile?.institution]
                          .filter(Boolean)
                          .join(" · ") || "Scholar"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {(scholar.matchReasons ?? []).slice(0, 2).map((reason) => (
                      <Badge key={reason} variant="accent" className="font-normal">
                        {reason}
                      </Badge>
                    ))}
                    {(!scholar.matchReasons || scholar.matchReasons.length === 0) && (
                      <Badge variant="secondary" className="font-normal">
                        {scholar.profile?.subjects?.[0] ?? "New scholar"}
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={
                        scholar.relationship.isPartner ||
                        Boolean(scholar.relationship.outgoingPendingId)
                      }
                      onClick={() => openRequest(scholar)}
                    >
                      <UserPlus className="size-3.5" />
                      {scholar.relationship.isPartner
                        ? "Partners"
                        : scholar.relationship.outgoingPendingId
                          ? "Request sent"
                          : "Send request"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setProfileTarget(scholar)}
                    >
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No suggestions yet"
            description="Add a few subjects, your availability, and how you like to study — then recommendations will appear here."
            action={
              <Button asChild size="sm">
                <Link href="/dashboard/scholar/profile">Complete my profile</Link>
              </Button>
            }
            className="py-8"
          />
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Browse all scholars</h2>
          <span className="text-xs text-muted-foreground">
            {scholars.isLoading ? "Searching…" : `${meta.total} public profiles`}
          </span>
        </div>

        <Card className="border-border/70">
          <CardContent className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="find-partners-search"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Search by name
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="find-partners-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="e.g. Maya"
                    className="pl-9"
                  />
                </div>
              </div>
              <FilterSelect
                label="Subject"
                value={subject}
                onChange={(value) => {
                  setSubject(value);
                  setPage(1);
                }}
                options={SUBJECTS}
                allLabel="All subjects"
              />
              <FilterSelect
                label="Education level"
                value={educationLevel}
                onChange={(value) => {
                  setEducationLevel(value);
                  setPage(1);
                }}
                options={EDUCATION_LEVELS}
                allLabel="Any level"
              />
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Available on</label>
                <div className="flex gap-2">
                  <Select
                    value={availability}
                    onValueChange={(value) => {
                      setAvailability(value);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger aria-label="Available day">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>Any day</SelectItem>
                      {AVAILABLE_DAYS.map((day) => (
                        <SelectItem key={day} value={day}>
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={resetFilters}
                    disabled={!hasFilters}
                    aria-label="Clear filters"
                  >
                    <RotateCcw className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4">
          {scholars.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : scholars.isError ? (
            <EmptyState
              icon={AlertCircle}
              title="Couldn't load scholars"
              description={errorMessage(scholars.error)}
              action={
                <Button variant="outline" onClick={() => scholars.refetch()}>
                  Try again
                </Button>
              }
            />
          ) : scholars.data && scholars.data.items.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {scholars.data.items.map((scholar) => (
                <ScholarCard
                  key={scholar.id}
                  scholar={scholar}
                  onView={() => setProfileTarget(scholar)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={SearchX}
              title="No scholars match those filters"
              description="Try a different subject, level, or clear the search to see all public profiles."
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>

        <div className="mt-6">
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      </section>

      <ScholarProfileDialog
        scholar={profileTarget}
        open={Boolean(profileTarget)}
        onOpenChange={(open) => !open && setProfileTarget(null)}
        footer={profileTarget ? footerFor(profileTarget) : null}
      />

      <PartnerRequestDialog
        scholar={requestTarget}
        open={Boolean(requestTarget)}
        onOpenChange={(open) => !open && setRequestTarget(null)}
      />
    </div>
  );
}

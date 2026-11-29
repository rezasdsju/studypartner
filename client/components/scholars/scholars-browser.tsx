"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, RotateCcw, Search, SearchX, SlidersHorizontal, Users } from "lucide-react";
import { apiList, buildQuery, errorMessage } from "@/lib/api";
import { AVAILABLE_DAYS, EDUCATION_LEVELS, PAGE_SIZE, SUBJECTS } from "@/lib/constants";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ScholarCard } from "@/components/scholars/scholar-card";
import { ScholarProfileDialog } from "@/components/scholars/scholar-profile-dialog";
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
import type { ScholarListItem } from "@/types";

const ALL = "all";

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

export function ScholarsBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useCurrentUser();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [institution, setInstitution] = useState(searchParams.get("institution") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [debouncedInstitution, setDebouncedInstitution] = useState(institution);
  const [subject, setSubject] = useState(searchParams.get("subject") ?? ALL);
  const [educationLevel, setEducationLevel] = useState(searchParams.get("educationLevel") ?? ALL);
  const [availability, setAvailability] = useState(searchParams.get("availability") ?? ALL);
  const [page, setPage] = useState(() => {
    const value = Number(searchParams.get("page"));
    return Number.isFinite(value) && value > 0 ? value : 1;
  });
  const [selected, setSelected] = useState<ScholarListItem | null>(null);

  const firstDebounce = useRef(true);

  useEffect(() => {
    if (firstDebounce.current) {
      firstDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setDebouncedInstitution(institution);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, institution]);

  const filters = {
    q: debouncedSearch,
    institution: debouncedInstitution,
    subject: subject === ALL ? "" : subject,
    educationLevel: educationLevel === ALL ? "" : educationLevel,
    availability: availability === ALL ? "" : availability,
  };

  useEffect(() => {
    const query = buildQuery({ ...filters, page: page > 1 ? page : "" });
    const next = `/scholars${query}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) {
      router.replace(next, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, debouncedInstitution, subject, educationLevel, availability, page, router]);

  const query = useQuery({
    queryKey: ["scholars", filters, page],
    queryFn: () =>
      apiList<ScholarListItem>(
        `/api/scholars${buildQuery({ ...filters, page, limit: PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  });

  const scholars = query.data?.items ?? [];
  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters =
    Boolean(debouncedSearch || debouncedInstitution) ||
    subject !== ALL ||
    educationLevel !== ALL ||
    availability !== ALL;

  function resetFilters() {
    setSearch("");
    setInstitution("");
    setDebouncedSearch("");
    setDebouncedInstitution("");
    setSubject(ALL);
    setEducationLevel(ALL);
    setAvailability(ALL);
    setPage(1);
  }

  return (
    <>
      <Card className="border-border/70">
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <SlidersHorizontal className="size-4 text-muted-foreground" />
            Refine your search
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="scholar-search"
                className="text-xs font-medium text-muted-foreground"
              >
                Search by name
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="scholar-search"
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
            <FilterSelect
              label="Available on"
              value={availability}
              onChange={(value) => {
                setAvailability(value);
                setPage(1);
              }}
              options={AVAILABLE_DAYS}
              allLabel="Any day"
            />
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <label
                htmlFor="scholar-institution"
                className="text-xs font-medium text-muted-foreground"
              >
                Institution
              </label>
              <Input
                id="scholar-institution"
                value={institution}
                onChange={(event) => setInstitution(event.target.value)}
                placeholder="e.g. University of Lagos"
              />
            </div>
            <Button
              variant="ghost"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="sm:w-auto"
            >
              <RotateCcw className="size-4" /> Clear filters
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {query.isLoading ? (
            "Looking for scholars…"
          ) : (
            <>
              <span className="font-semibold text-foreground">{meta.total}</span>{" "}
              {meta.total === 1 ? "scholar" : "scholars"} found
            </>
          )}
        </p>
        {hasFilters && (
          <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <Users className="size-3.5" /> Filtered from public profiles
          </span>
        )}
      </div>

      {query.isLoading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          className="mt-4"
          icon={AlertCircle}
          title="We couldn't load scholars"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : scholars.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={SearchX}
          title="No scholars match those filters"
          description="Try a different subject or clear your filters to see everyone who is currently discoverable."
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button asChild>
                <Link href="/register">Create your profile</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scholars.map((scholar) => (
            <ScholarCard key={scholar.id} scholar={scholar} onView={() => setSelected(scholar)} />
          ))}
        </div>
      )}

      <div className="mt-6">
        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      <ScholarProfileDialog
        scholar={selected}
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        footer={
          selected ? (
            user ? (
              user.id === selected.id ? (
                <Button asChild>
                  <Link href="/dashboard/scholar/profile">Edit my profile</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link
                    href={`/dashboard/scholar/find-partners?q=${encodeURIComponent(selected.name)}`}
                  >
                    Connect in your dashboard
                  </Link>
                </Button>
              )
            ) : (
              <>
                <Button variant="outline" asChild>
                  <Link href={`/sign-in?redirect=${encodeURIComponent("/scholars")}`}>
                    Sign in to connect
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Create a free profile</Link>
                </Button>
              </>
            )
          ) : null
        }
      />
    </>
  );
}

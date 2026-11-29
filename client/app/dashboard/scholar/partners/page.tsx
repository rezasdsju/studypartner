"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Mail,
  Search,
  UserMinus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, errorMessage } from "@/lib/api";
import { initials } from "@/lib/utils";
import { ScholarProfileDialog } from "@/components/scholars/scholar-profile-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { PartnerUser } from "@/types";

const PAGE_SIZE = 12;

export default function PartnersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<PartnerUser | null>(null);
  const [removeTarget, setRemoveTarget] = useState<PartnerUser | null>(null);

  const query = useQuery({
    queryKey: ["partners", page],
    queryFn: () => apiList<PartnerUser>(`/api/partners?page=${page}&limit=${PAGE_SIZE}`),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiSend(`/api/partners/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Partner removed", {
        description: "You can send a new request at any time.",
      });
      void queryClient.invalidateQueries({ queryKey: ["partners"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["scholars"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const meta = query.data?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const partners = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Connections"
        title="My study partners"
        description="The people you've agreed to study with. Remove a connection at any time — it does not notify them publicly."
        actions={
          <Button asChild>
            <Link href="/dashboard/scholar/find-partners">
              <Search className="size-4" /> Find more partners
            </Link>
          </Button>
        }
      />

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load your partners"
          description={errorMessage(query.error)}
          action={
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          }
        />
      ) : partners.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No study partners yet"
          description="Send a thoughtful request to someone who shares your subjects or schedule. Your partners will appear here once they accept."
          action={
            <Button asChild>
              <Link href="/dashboard/scholar/find-partners">Find your first partner</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {partners.map((partner) => (
              <Card key={partner.id} className="transition-shadow hover:shadow-md">
                <CardContent className="flex h-full flex-col p-5">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-12">
                      {partner.image && <AvatarImage src={partner.image} alt={partner.name} />}
                      <AvatarFallback>{initials(partner.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-semibold">{partner.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <Building2 className="size-3.5 shrink-0" />
                        {partner.profile?.institution || "Independent scholar"}
                      </p>
                      {partner.email && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <Mail className="size-3.5 shrink-0" />
                          {partner.email}
                        </p>
                      )}
                    </div>
                    <Badge variant="success">Partner</Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {partner.profile?.educationLevel && (
                      <Badge variant="secondary">{partner.profile.educationLevel}</Badge>
                    )}
                    {(partner.profile?.subjects ?? []).slice(0, 3).map((subject) => (
                      <Badge key={subject} variant="outline">
                        {subject}
                      </Badge>
                    ))}
                    {(partner.profile?.subjects?.length ?? 0) === 0 && (
                      <span className="text-xs text-muted-foreground">No subjects listed</span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
                    {partner.profile?.bio || "No bio yet."}
                  </p>

                  <div className="mt-auto flex gap-2 pt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setSelected(partner)}
                    >
                      View profile
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setRemoveTarget(partner)}
                    >
                      <UserMinus className="size-3.5" /> Remove
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      <div className="rounded-xl border bg-muted/25 p-4 text-xs leading-relaxed text-muted-foreground">
        <BookOpen className="mb-1 inline size-3.5" /> A partnership is mutual: both scholars see each
        other&apos;s profile and can schedule sessions together. Removing a partner does not delete
        shared groups, sessions, or resources.
      </div>

      <ScholarProfileDialog
        scholar={
          selected
            ? {
                id: selected.id,
                name: selected.name,
                image: selected.image,
                email: selected.email,
                profile: selected.profile,
                relationship: {
                  isPartner: true,
                  outgoingPendingId: null,
                  incomingPendingId: null,
                },
              }
            : null
        }
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        footer={
          selected ? (
            <>
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  setRemoveTarget(selected);
                  setSelected(null);
                }}
              >
                <UserMinus className="size-4" /> Remove partner
              </Button>
              <Button asChild>
                <Link href={`/dashboard/scholar/sessions?invite=${selected.id}`}>
                  Schedule a session
                </Link>
              </Button>
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title={`Remove ${removeTarget?.name ?? "this partner"}?`}
        description="You will no longer be study partners. You can send a new request later if you want to reconnect."
        confirmLabel="Remove partner"
        onConfirm={async () => {
          if (removeTarget) await remove.mutateAsync(removeTarget.id);
        }}
      />
    </div>
  );
}

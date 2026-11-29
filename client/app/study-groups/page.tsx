import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { GroupsBrowser } from "@/components/groups/groups-browser";
import { ShieldCheck, UsersRound } from "lucide-react";

export const metadata = {
  title: "Study groups",
  description:
    "Browse public study groups by subject, join a group, or start your own with StudyPartner.",
};

export default function StudyGroupsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <Badge variant="accent" className="mb-4 gap-1.5 px-3 py-1">
              <UsersRound className="size-3.5" /> Study groups
            </Badge>
            <h1 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">
              A small room for the work.
            </h1>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Public groups are open to join. Private groups review every request, so the space
              stays intentional. Find a subject you care about and meet the people already in it.
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-success" />
              Group managers control membership, capacity, and shared resources.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Suspense
            fallback={
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-72 animate-pulse rounded-xl border bg-card" />
                ))}
              </div>
            }
          >
            <GroupsBrowser />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

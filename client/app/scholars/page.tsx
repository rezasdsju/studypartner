import { Suspense } from "react";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { ScholarsBrowser } from "@/components/scholars/scholars-browser";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Sparkles } from "lucide-react";

export const metadata = {
  title: "Find scholars",
  description:
    "Browse public scholar profiles by subject, education level, institution, and weekly availability.",
};

export default function ScholarsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <Badge variant="accent" className="mb-4 gap-1.5 px-3 py-1">
              <GraduationCap className="size-3.5" /> Scholar directory
            </Badge>
            <h1 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">
              Find someone who gets it.
            </h1>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Every profile here is public by choice. Filter by subject, level, institution, or the
              days you actually study — then sign in to send a partner request.
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" />
              Profiles marked private never appear in this directory.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Suspense
            fallback={
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-64 animate-pulse rounded-xl border bg-card" />
                ))}
              </div>
            }
          >
            <ScholarsBrowser />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

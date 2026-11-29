import Link from "next/link";
import { ArrowLeft, CalendarClock, Library, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const highlights = [
  {
    icon: UsersRound,
    title: "Matched on what matters",
    description: "Subjects, study style, level, and the days you are actually free.",
  },
  {
    icon: CalendarClock,
    title: "Sessions with a shape",
    description: "Schedule online or in-person study time and keep it in one calendar.",
  },
  {
    icon: Library,
    title: "Resources that stay found",
    description: "Share notes and links by subject, not in a chat that scrolls away.",
  },
];

export function AuthShell({
  mode,
  title,
  subtitle,
  children,
  footer,
}: {
  mode: "sign-in" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-black/15 blur-3xl" />

        <div className="relative">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-primary-foreground/80 transition-colors hover:text-primary-foreground"
          >
            <ArrowLeft className="size-4" /> Back to StudyPartner
          </Link>
        </div>

        <div className="relative my-auto max-w-md py-12">
          <Badge className="mb-5 border-white/20 bg-white/10 px-3 py-1 text-primary-foreground">
            <Sparkles className="size-3.5" />
            {mode === "register" ? "Free for every scholar" : "Welcome back"}
          </Badge>
          <h2 className="text-balance font-serif text-4xl leading-tight tracking-tight">
            {mode === "register"
              ? "Study is easier when someone else is expecting you."
              : "Your people are already here."}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-primary-foreground/75">
            {mode === "register"
              ? "Create a profile in under two minutes, then find partners, groups, and sessions that fit the way you actually study."
              : "Pick up where you left off — partners, groups, sessions, and resources are waiting in your dashboard."}
          </p>

          <div className="mt-10 space-y-5">
            {highlights.map((highlight) => (
              <div key={highlight.title} className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10">
                  <highlight.icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{highlight.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-primary-foreground/70">
                    {highlight.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative flex items-center gap-1.5 text-xs text-primary-foreground/60">
          <ShieldCheck className="size-3.5" /> Private profiles and report tools built in.
        </p>
      </aside>

      <main className="flex flex-col bg-background">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
            >
              Home
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-10 pt-4 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h1 className="font-serif text-3xl tracking-tight">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            </div>

            <Card className="border-border/70 shadow-sm">
              <CardContent className="p-5 sm:p-6">{children}</CardContent>
            </Card>

            <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

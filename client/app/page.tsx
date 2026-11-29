import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Compass,
  Library,
  MessageSquareText,
  Search,
  Sparkles,
  UserPlus,
  Users,
  UsersRound,
  Video,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Search,
    title: "Smart partner matching",
    description:
      "Recommendations based on shared subjects, education level, study methods, and weekly availability — not random connections.",
  },
  {
    icon: UsersRound,
    title: "Focused study groups",
    description:
      "Create public or private groups with member limits, join requests, and manager controls that keep every space intentional.",
  },
  {
    icon: CalendarClock,
    title: "Sessions that stick",
    description:
      "Schedule online or in-person sessions, invite partners or group members, and track upcoming and completed study time.",
  },
  {
    icon: Library,
    title: "A shared resource shelf",
    description:
      "Share PDFs, notes, and links with your group. Everything is searchable and filterable by subject and type.",
  },
  {
    icon: MessageSquareText,
    title: "Notifications that matter",
    description:
      "Partner requests, join approvals, session changes, and new resources arrive in one calm, unread-counted inbox.",
  },
  {
    icon: BookOpenCheck,
    title: "Progress you can see",
    description:
      "Your dashboard keeps partners, groups, sessions, and resources in view so momentum never quietly disappears.",
  },
];

const steps = [
  {
    icon: UserPlus,
    title: "Build a scholar profile",
    description:
      "Share your institution, subjects, goals, and the days you actually study. Choose whether your profile is public or private.",
  },
  {
    icon: Compass,
    title: "Find your people",
    description:
      "Browse scholars, filter by subject or availability, and send a thoughtful partner request with a short note.",
  },
  {
    icon: CalendarClock,
    title: "Study on purpose",
    description:
      "Join a group, schedule a session, invite your partners, and keep resources in one shared place.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/60">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -right-40 -top-48 size-[34rem] rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -left-32 top-40 size-[26rem] rounded-full bg-accent/60 blur-3xl dark:bg-accent/20" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          </div>

          <div className="mx-auto grid max-w-6xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
            <div>
              <Badge variant="accent" className="mb-5 gap-1.5 px-3 py-1">
                <Sparkles className="size-3.5" /> Built for students who learn out loud
              </Badge>
              <h1 className="text-balance font-serif text-4xl leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Study better,
                <br />
                <span className="text-primary">together.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                StudyPartner connects you with scholars who share your subjects, schedule, and
                ambition. Find a partner, build a group, and turn scattered study hours into real
                progress.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/register">
                    Start studying together <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/scholars">
                    <Search className="size-4" /> Browse scholars
                  </Link>
                </Button>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["Free for scholars", "Public or private profiles", "No endless group chats"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-success" /> {item}
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/15 via-transparent to-accent/50 blur-2xl" />
              <Card className="overflow-hidden border-border/70 shadow-xl">
                <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
                      <CalendarClock className="size-4" />
                    </span>
                    Next study session
                  </div>
                  <Badge variant="success">Confirmed</Badge>
                </div>
                <CardContent className="space-y-4 p-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Linear Algebra · Group session
                    </p>
                    <p className="mt-1 text-lg font-semibold">Eigenvalues & diagonalisation</p>
                    <p className="mt-1 text-sm text-muted-foreground">Today · 6:00 – 7:30 PM</p>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {["AM", "JT", "RK"].map((initials, index) => (
                          <span
                            key={initials}
                            className={`grid size-7 place-items-center rounded-full border-2 border-background text-[10px] font-semibold ${
                              index === 0
                                ? "bg-primary text-primary-foreground"
                                : index === 1
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            {initials}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">3 participants</span>
                    </div>
                    <Button size="sm" variant="outline" className="h-7 text-xs">
                      <Video className="size-3.5" /> Join
                    </Button>
                  </div>
                  <div className="grid gap-2">
                    <div className="flex items-center gap-3 rounded-lg border p-3">
                      <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
                        <Users className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">3 new partner matches</p>
                        <p className="text-xs text-muted-foreground">
                          Shared Mathematics · free Tuesday evenings
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </div>
                    <div className="flex items-center gap-3 rounded-lg border p-3">
                      <span className="grid size-8 place-items-center rounded-full bg-accent text-accent-foreground">
                        <Library className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">New resource in Calculus II</p>
                        <p className="text-xs text-muted-foreground">
                          Integration techniques · shared by Maya
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Feature strip */}
        <section className="border-b border-border/60 bg-muted/25">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
            {[
              { label: "Partner matching", value: "Subjects + schedule" },
              { label: "Groups", value: "Public or private" },
              { label: "Sessions", value: "Online or in person" },
              { label: "Resources", value: "Organised by subject" },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-medium">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Everything in one place
            </p>
            <h2 className="mt-3 text-balance font-serif text-3xl tracking-tight sm:text-4xl">
              Less searching. More studying.
            </h2>
            <p className="mt-4 text-muted-foreground">
              StudyPartner replaces the scattered group chats, half-empty calendars, and lost PDFs
              with one focused academic workspace.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="group transition-shadow hover:shadow-md">
                <CardContent className="p-6">
                  <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:-translate-y-0.5">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="text-base font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-border/60 bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  How it works
                </p>
                <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">
                  From &ldquo;studying alone&rdquo; to a rhythm
                </h2>
              </div>
              <Button asChild variant="outline">
                <Link href="/about">
                  Learn more <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <Card key={step.title} className="relative overflow-hidden">
                  <CardContent className="p-6">
                    <span className="absolute right-4 top-3 font-serif text-5xl font-semibold text-primary/10">
                      0{index + 1}
                    </span>
                    <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                      <step.icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Subjects */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border bg-card p-6 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-md">
                <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
                  Find scholars in your field
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  From mathematics to medicine, browse public profiles by subject, education level,
                  institution, and availability.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 lg:max-w-xl lg:justify-end">
                {[
                  "Mathematics",
                  "Computer Science",
                  "Physics",
                  "Medicine",
                  "Economics",
                  "Law",
                  "Literature",
                  "Engineering",
                ].map((subject) => (
                  <Link
                    key={subject}
                    href={`/scholars?subject=${encodeURIComponent(subject)}`}
                    className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                  >
                    {subject}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-28 left-1/3 size-80 rounded-full bg-black/10 blur-3xl" />
            <div className="relative max-w-2xl">
              <h2 className="text-balance font-serif text-3xl tracking-tight sm:text-4xl">
                Your next study partner is already here.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
                Create a free scholar profile, tell us how you like to study, and start finding
                people who make the work lighter.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" variant="secondary">
                  <Link href="/register">
                    Create your profile <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/30 bg-transparent text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                >
                  <Link href="/study-groups">Explore study groups</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

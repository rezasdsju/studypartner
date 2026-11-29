import Link from "next/link";
import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles, Target } from "lucide-react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const values = [
  {
    icon: HeartHandshake,
    title: "Study is social",
    description:
      "The best learning happens when you can ask a question without apologising for it. StudyPartner makes that easier.",
  },
  {
    icon: Target,
    title: "Intent over volume",
    description:
      "Profiles capture subjects, availability, and study methods so connections start with alignment instead of guesswork.",
  },
  {
    icon: ShieldCheck,
    title: "Safe by design",
    description:
      "Private profiles, manager-controlled groups, report tools, and admin moderation keep the community accountable.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b bg-muted/25">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              About StudyPartner
            </p>
            <h1 className="mt-3 text-balance font-serif text-4xl tracking-tight sm:text-5xl">
              A quieter place to learn together.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              StudyPartner was built around a simple observation: students don&apos;t need another
              endless chat. They need the right two or three people, a clear time, and a shared
              place for the work.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            {values.map((value) => (
              <Card key={value.title}>
                <CardContent className="p-6">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <value.icon className="size-5" />
                  </span>
                  <h2 className="mt-4 text-base font-semibold">{value.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {value.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="border-y bg-muted/25">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="font-serif text-3xl tracking-tight">How matching works</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Recommendations are generated from your own profile — never from paid placement or
                hidden scoring. We look at shared subjects, education level, study methods,
                availability, preferred time, and institution.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                You stay in control: every connection begins with a request, and you can remove a
                partner at any time. Private profiles are excluded from discovery and only visible
                to you, administrators, and existing partners.
              </p>
            </div>
            <div className="space-y-3">
              {[
                "Shared subjects carry the most weight",
                "Availability overlap beats vague intentions",
                "Institution and education level add context",
                "Pending and existing connections are never suggested twice",
              ].map((item, index) => (
                <div key={item} className="flex items-start gap-3 rounded-xl border bg-card p-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border bg-card p-8 sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <div className="mb-2 flex items-center gap-2 text-primary">
                  <Sparkles className="size-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Community guidelines
                  </span>
                </div>
                <h2 className="font-serif text-2xl tracking-tight">
                  Be the study partner you&apos;d want.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Show up when you say you will, share resources you have the right to share, and
                  treat every scholar with respect. Harassment, plagiarism, and spam are not
                  welcome — and can be reported from any profile, group, session, or resource.
                </p>
              </div>
              <Button asChild>
                <Link href="/register">
                  Join the community <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

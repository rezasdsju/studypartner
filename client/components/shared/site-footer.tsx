import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            A calmer way to study together. Find the right partners, build focused groups, and keep
            your learning momentum.
          </p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Discover
          </p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-primary" href="/scholars">Find scholars</Link></li>
            <li><Link className="hover:text-primary" href="/study-groups">Study groups</Link></li>
            <li><Link className="hover:text-primary" href="/about">How it works</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Account
          </p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-primary" href="/register">Create account</Link></li>
            <li><Link className="hover:text-primary" href="/sign-in">Sign in</Link></li>
            <li><Link className="hover:text-primary" href="/dashboard/scholar">Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Support
          </p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-primary" href="/contact">Contact us</Link></li>
            <li><Link className="hover:text-primary" href="/about">Community guidelines</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} StudyPartner. Built for curious minds.
      </div>
    </footer>
  );
}

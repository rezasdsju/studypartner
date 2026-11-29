import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-muted/30 px-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          403 · Forbidden
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">You don&apos;t have access</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This area is restricted to a different account role. If you believe this is a mistake,
          contact the platform administrator.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="size-4" /> Back home
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/scholar">Go to my dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  href = "/",
  compact = false,
}: {
  className?: string;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("group flex items-center gap-2.5 font-semibold tracking-tight", className)}
    >
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform group-hover:-rotate-3">
        <GraduationCap className="size-5" />
      </span>
      {!compact && (
        <span className="text-[1.05rem] leading-none">
          Study<span className="text-primary">Partner</span>
        </span>
      )}
    </Link>
  );
}

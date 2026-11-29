"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function MultiSelectChips({
  options,
  value,
  onChange,
  max,
  disabled,
}: {
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const selected = value.includes(option);
        const atLimit = typeof max === "number" && value.length >= max && !selected;
        return (
          <button
            key={option}
            type="button"
            disabled={disabled || atLimit}
            aria-pressed={selected}
            onClick={() =>
              onChange(selected ? value.filter((item) => item !== option) : [...value, option])
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              selected
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
              (disabled || atLimit) && "cursor-not-allowed opacity-50",
            )}
          >
            {selected && <Check className="size-3" />}
            {option}
          </button>
        );
      })}
    </div>
  );
}

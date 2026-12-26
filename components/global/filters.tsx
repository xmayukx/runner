import { cn } from "@/lib/utils";
import React from "react";

/** A small row of either-or choices. */
export default function Filters({ label, options, value, onChange }: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg border p-1">
      {options.map((option) => (
        <button
          key={option}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn("h-8 rounded-md px-3 text-sm text-muted-foreground", value === option && "bg-accent font-medium text-foreground")}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

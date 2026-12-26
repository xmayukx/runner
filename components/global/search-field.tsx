import { Search } from "lucide-react";
import React from "react";

export default function SearchField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border px-3 py-2 text-muted-foreground focus-within:border-ring">
      <Search className="size-4 shrink-0" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        className="w-full bg-transparent text-sm text-foreground outline-none"
      />
    </label>
  );
}

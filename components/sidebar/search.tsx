"use client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import React from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: { name: string; href: string }[];
  workflows: { id: string; name: string }[];
};

export default function Search({ open, onOpenChange, pages, workflows }: Props) {
  const router = useRouter();
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">Search</DialogTitle>
      <CommandInput placeholder="Search pages and workflows" />
      <CommandList>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        {workflows.length > 0 && (
          <CommandGroup heading="Workflows">
            {workflows.map((w) => (
              <CommandItem key={w.id} value={`${w.name} ${w.id}`} onSelect={() => go(`/workflows/editor/${w.id}`)}>
                {w.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Pages">
          {pages.map((p) => (
            <CommandItem key={p.href} value={p.name} onSelect={() => go(p.href)}>
              {p.name}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

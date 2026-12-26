"use client";
import { motion } from "framer-motion";
import { GitBranch } from "lucide-react";
import React from "react";
import { cn } from "@/lib/utils";
import SceneCard from "./scene-card";
import { useTimeline } from "./use-timeline";

// 0 all off, 1-3 each one is turned on
const WAITS = [1200, 1100, 1100, 4000];

const FLOWS = [
  { name: "Send PDFs to finance", route: "Drive to Slack" },
  { name: "Announce new files", route: "Drive to Discord" },
  { name: "Log files in Notion", route: "Drive to Notion" },
];

export default function WorkflowsScene({ className }: { className?: string }) {
  const { ref, step, paused, setPaused, moving } = useTimeline(WAITS);

  return (
    <SceneCard
      ref={ref}
      icon={GitBranch}
      title="Your workflows"
      text="Turn one on and it starts listening."
      className={className}
      paused={paused}
      onPause={moving ? () => setPaused(!paused) : undefined}
    >
      <ul className="absolute bottom-0 left-6 right-0 overflow-hidden rounded-tl-2xl border border-b-0 border-r-0 bg-card shadow-2xl md:left-8">
        {FLOWS.map(({ name, route }, i) => {
          const on = step > i;
          return (
            <li key={name} className="flex items-center gap-3 border-b px-4 py-4 last:border-b-0">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{name}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={cn("size-1.5 shrink-0 rounded-full", on ? "bg-success" : "bg-input")} />
                  <span className="truncate">{on ? `${route}, listening` : `${route}, off`}</span>
                </span>
              </span>
              <span className={cn("flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors", on ? "justify-end bg-primary" : "bg-input")}>
                <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className="size-4 rounded-full bg-white" />
              </span>
            </li>
          );
        })}
      </ul>
    </SceneCard>
  );
}

"use client";
import { motion } from "framer-motion";
import { Activity, FileText } from "lucide-react";
import Image from "next/image";
import React from "react";
import { cn } from "@/lib/utils";
import SceneCard from "./scene-card";
import { useTimeline } from "./use-timeline";

// 0 empty, 1-3 files arrive, 4 the last one fails, 5 the alert lands
const WAITS = [500, 800, 800, 1200, 1100, 4200];

const RUNS = [
  { file: "Logo.png", flow: "Announce new files" },
  { file: "Notes.docx", flow: "Log files in Notion" },
  { file: "Invoice-0143.pdf", flow: "Send PDFs to finance" },
];

export default function RunsScene({ className }: { className?: string }) {
  const { ref, step, paused, setPaused, moving } = useTimeline(WAITS);

  return (
    <SceneCard
      ref={ref}
      icon={Activity}
      title="Runs and alerts"
      text="See every file, and hear about it when one fails."
      className={className}
      paused={paused}
      onPause={moving ? () => setPaused(!paused) : undefined}
    >
      <ul className="absolute bottom-40 left-6 flex w-[82%] flex-col gap-2 md:bottom-4 md:left-8 md:w-[56%]">
        {RUNS.map(({ file, flow }, i) => {
          const shown = step > i;
          const last = i === RUNS.length - 1;
          const failed = last && step >= 4;
          return (
            <motion.li
              key={file}
              initial={false}
              animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 16 }}
              className={cn("flex items-center gap-3 rounded-xl border bg-card px-4 py-2.5", failed && "border-destructive/70")}
            >
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{file}</span>
                <span className={cn("block truncate text-xs text-muted-foreground", failed && "text-destructive")}>
                  {failed ? "Slack: channel_not_found" : flow}
                </span>
              </span>
              <span className={cn("shrink-0 text-xs", failed ? "text-destructive" : last ? "text-muted-foreground" : "text-success")}>
                {failed ? "Failed" : last ? "Sending" : "Done"}
              </span>
            </motion.li>
          );
        })}
      </ul>

      <motion.div
        initial={false}
        animate={{ opacity: step >= 5 ? 1 : 0, x: step >= 5 ? 0 : 60 }}
        transition={{ type: "spring", stiffness: 180, damping: 22 }}
        className="absolute bottom-3 right-0 w-[78%] rounded-l-2xl border border-r-0 bg-popover p-4 shadow-2xl md:bottom-10 md:w-[40%]"
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Image src="/discord.png" alt="" width={16} height={16} className="size-4 object-contain" /> #alerts
        </p>
        <p className="pt-2 text-sm">
          <span className="font-medium">Runner</span> <span className="text-xs text-muted-foreground">just now</span>
        </p>
        <p className="text-sm text-muted-foreground">Send PDFs to finance failed on Invoice-0143.pdf</p>
      </motion.div>
    </SceneCard>
  );
}

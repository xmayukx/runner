"use client";
import { motion } from "framer-motion";
import { Check, GitBranch, HardDrive, Workflow } from "lucide-react";
import Image from "next/image";
import React from "react";
import { cn } from "@/lib/utils";
import SceneCard from "./scene-card";
import { useTimeline } from "./use-timeline";

// 0 empty, 1-3 blocks drop in, 4-6 the file travels, 7 the message arrives
const WAITS = [500, 500, 500, 900, 900, 900, 900, 4000];

const BLOCKS = [
  { icon: HardDrive, name: "Google Drive", detail: "A file is added", result: "Invoice-0142.pdf" },
  { icon: GitBranch, name: "Condition", detail: "Only PDFs continue", result: "It is a PDF" },
  { icon: null, name: "Slack", detail: "Post to #finance", result: "Sent" },
];

export default function EditorScene({ className }: { className?: string }) {
  const { ref, step, paused, setPaused, moving } = useTimeline(WAITS);

  return (
    <SceneCard
      ref={ref}
      icon={Workflow}
      title="The editor"
      text="Add a condition, so only PDFs reach finance."
      className={className}
      paused={paused}
      onPause={moving ? () => setPaused(!paused) : undefined}
    >
      <div className="absolute bottom-0 left-6 h-[25rem] w-[78%] overflow-hidden rounded-t-2xl border border-b-0 bg-card shadow-2xl md:left-8 md:h-[17.5rem] md:w-[58%]">
        <div className="flex items-center justify-between border-b px-4 py-2.5 text-sm">
          <span className="font-medium">Send PDFs to finance</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" /> On
          </span>
        </div>
        <div className="flex h-full flex-col items-center bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] px-4 pt-4 [background-size:16px_16px]">
          {BLOCKS.map(({ icon: Icon, name, detail, result }, i) => {
            const shown = step > i;
            const done = step >= i + 4;
            return (
              <React.Fragment key={name}>
                {i > 0 && (
                  <span className="relative h-5 w-px bg-input">
                    <motion.span
                      className="absolute inset-x-[-0.5px] top-0 w-0.5 bg-primary"
                      initial={false}
                      animate={{ height: done ? "100%" : "0%" }}
                      transition={{ duration: 0.35 }}
                    />
                  </span>
                )}
                <motion.div
                  initial={false}
                  animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : -14 }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  className={cn(
                    "flex w-full max-w-xs items-center gap-3 rounded-xl border bg-secondary px-3 py-2",
                    step === i + 4 && "border-primary",
                  )}
                >
                  {Icon ? (
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Image src="/slack.png" alt="" width={16} height={16} className="shrink-0" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">{name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{done ? result : detail}</span>
                  </span>
                  <Check className={cn("size-4 shrink-0 text-success transition-opacity", done ? "opacity-100" : "opacity-0")} />
                </motion.div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <motion.div
        initial={false}
        animate={{ opacity: step >= 7 ? 1 : 0, y: step >= 7 ? 0 : 60 }}
        transition={{ type: "spring", stiffness: 180, damping: 22 }}
        className="absolute bottom-2 right-0 w-[72%] rounded-l-2xl border border-r-0 bg-popover p-4 shadow-2xl md:bottom-16 md:w-[46%]"
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Image src="/slack.png" alt="" width={16} height={16} /> #finance
        </p>
        <p className="pt-2 text-sm">
          <span className="font-medium">Runner</span> <span className="text-xs text-muted-foreground">just now</span>
        </p>
        <p className="text-sm text-muted-foreground">New invoice in Drive:</p>
        <p className="truncate text-sm text-[hsl(var(--ring))]">Invoice-0142.pdf</p>
      </motion.div>
    </SceneCard>
  );
}

"use client";
import { motion } from "framer-motion";
import { Check, Plug } from "lucide-react";
import Image from "next/image";
import React from "react";
import { cn } from "@/lib/utils";
import SceneCard from "./scene-card";
import { useTimeline } from "./use-timeline";

// 0 empty, 1-4 apps slide in, 5-8 each one connects
const WAITS = [400, 250, 250, 250, 700, 600, 600, 600, 4000];

const APPS = [
  { name: "Google Drive", src: "/googleDrive.png" },
  { name: "Discord", src: "/discord.png" },
  { name: "Slack", src: "/slack.png" },
  { name: "Notion", src: "/notion.png" },
];

export default function ConnectionsScene({ className }: { className?: string }) {
  const { ref, step, paused, setPaused, moving } = useTimeline(WAITS);

  return (
    <SceneCard
      ref={ref}
      icon={Plug}
      title="Connections"
      text="Link your apps once, then use them anywhere."
      className={className}
      paused={paused}
      onPause={moving ? () => setPaused(!paused) : undefined}
    >
      <ul className="absolute bottom-4 left-6 right-0 flex flex-col gap-2 md:left-8 lg:left-5 xl:left-8">
        {APPS.map(({ name, src }, i) => {
          const shown = step > i;
          const connected = step >= i + 5;
          return (
            <motion.li
              key={name}
              initial={false}
              animate={{ opacity: shown ? 1 : 0, x: shown ? 0 : 60 }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              className="flex items-center gap-2.5 rounded-l-xl border border-r-0 bg-card py-3 pl-3 pr-2 shadow-xl"
            >
              <Image src={src} alt="" width={22} height={22} className="size-[22px] object-contain" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
              <span
                className={cn(
                  "flex items-center gap-1 shrink-0 rounded-full border px-2 py-1 text-xs",
                  connected ? "border-transparent text-success" : "text-muted-foreground",
                )}
              >
                {connected && <Check className="size-3.5" />}
                {connected ? "Connected" : "Connect"}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </SceneCard>
  );
}

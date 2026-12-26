"use client";
import { Pause, Play, type LucideIcon } from "lucide-react";
import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  icon: LucideIcon;
  title: string;
  text: string;
  className?: string;
  paused: boolean;
  onPause?: () => void;
  children: React.ReactNode;
};

/** A dashboard-coloured card: what it is at the top, the product moving below. */
const SceneCard = forwardRef<HTMLDivElement, Props>(function SceneCard(
  { icon: Icon, title, text, className, paused, onPause, children },
  ref,
) {
  return (
    // "dark" gives everything inside the same colours as the app
    <div ref={ref} className={cn("dark relative overflow-hidden rounded-2xl border bg-background text-foreground", className)}>
      <div className="p-6 md:p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[#8E98FF] to-primary text-primary-foreground shadow-lg shadow-primary/30">
          <Icon className="size-6" />
        </span>
        <h3 className="pt-4 text-2xl font-semibold">{title}</h3>
        <p className="max-w-sm pt-1 text-muted-foreground">{text}</p>
      </div>
      {onPause && (
        <button
          onClick={onPause}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border text-muted-foreground hover:text-foreground"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      )}
      <div aria-hidden>{children}</div>
    </div>
  );
});

export default SceneCard;

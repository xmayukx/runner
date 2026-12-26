"use client";
import { useInView } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Media } from "./media";

/**
 * Starts when it is scrolled to, waits while off screen, and plays once. The
 * only control is the same round button the product cards have.
 */
export default function DemoVideo({ media }: { media: Media }) {
  const video = useRef<HTMLVideoElement>(null);
  const inView = useInView(video, { amount: 0.5 });
  const [state, setState] = useState<"paused" | "playing" | "ended">("paused");
  // true when it must not start by itself: reduced motion, or the browser said no
  const [manual, setManual] = useState(false);
  const held = useRef(false); // the visitor pressed pause

  const play = () => {
    const v = video.current!;
    v.muted = true; // browsers only allow muted video to start by itself
    v.play().catch((e) => e.name === "NotAllowedError" && setManual(true));
  };

  useEffect(() => {
    const v = video.current!;
    if (!inView) return v.pause();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setManual(true);
    if (!held.current && !v.ended) play();
  }, [inView]);

  const toggle = () => {
    held.current = state === "playing";
    if (held.current) video.current!.pause();
    else play(); // after the end, this starts again from the beginning
  };

  const Icon = state === "playing" ? Pause : state === "ended" ? RotateCcw : Play;

  return (
    <>
      <video
        ref={video}
        src={media.src}
        // a still that says what this is, only for people who have to press play
        poster={manual ? media.poster : undefined}
        aria-label={`${media.title} (no sound)`}
        muted
        playsInline
        preload="metadata"
        onPlay={() => setState("playing")}
        onPause={(e) => setState(e.currentTarget.ended ? "ended" : "paused")}
        onEnded={() => setState("ended")}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        onClick={toggle}
        aria-label={state === "playing" ? "Pause video" : state === "ended" ? "Play video again" : "Play video"}
        className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border bg-background/80 text-muted-foreground backdrop-blur hover:text-foreground md:right-4 md:top-4"
      >
        <Icon className="size-4" />
      </button>
    </>
  );
}

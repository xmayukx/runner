"use client";
import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Steps through a scene while it is on screen. `waits` is how long each step
 * lasts. With reduced motion it stays on the last step, the finished picture.
 */
export function useTimeline(waits: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const prefersReduced = useReducedMotion();
  // the server can't know this setting, so only apply it once we're in the browser
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduced = mounted && !!prefersReduced;
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!inView || paused || reduced) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % waits.length), waits[step]);
    return () => clearTimeout(t);
  }, [inView, paused, reduced, step, waits]);

  return { ref, step: reduced ? waits.length - 1 : step, paused, setPaused, moving: !reduced };
}

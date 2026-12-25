"use client";

import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, ReactNode, useRef } from "react";

const Scene = dynamic(() => import("./scene"), { ssr: false });

// If WebGL is unavailable the copy still reads fine without the models.
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const steps = [
  { title: "A file lands in Drive", body: "Runner watches your Google Drive. Upload or change a file and the run starts." },
  { title: "Discord hears first", body: "Your message goes to the channel you chose, through a webhook you connect once." },
  { title: "Then your team on Slack", body: "Post the update to the channels that need it, without anyone copying links around." },
  { title: "Notion keeps the record", body: "Each run can add an entry to your database, so there is a history to look back on." },
];

export function HeroStory({ cta, display }: { cta: string; display: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const still = !!useReducedMotion();
  const active = useInView(ref);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const wordOpacity = useTransform(scrollYProgress, [0, 0.18], [1, 0]);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progress.current = v * steps.length;
  });

  return (
    <section ref={ref} className="relative bg-[#2432D9] text-[#F3F4FF]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div
          style={{ opacity: wordOpacity }}
          aria-hidden
          data-wordmark
          className={`${display} absolute inset-x-0 top-[21svh] flex justify-center text-[26vw] font-semibold leading-none tracking-[-0.03em] md:top-[10svh]`}
        >
          {"Runner".split("").map((c, i) => (
            <motion.span
              key={i}
              initial={still ? false : { y: "60%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.06, type: "spring", stiffness: 120, damping: 14 }}
              className="inline-block"
            >
              {c}
            </motion.span>
          ))}
        </motion.div>
        <div className="pointer-events-none absolute inset-0">
          <SceneBoundary>
            <Scene progress={progress} still={still} active={active} />
          </SceneBoundary>
        </div>
      </div>

      <div className="pointer-events-none relative -mt-[100svh]">
        <div className="flex h-[100svh] flex-col items-center justify-end px-5 pb-[7svh] text-center">
          <h1 className={`${display} pointer-events-auto text-3xl font-medium md:text-5xl`}>
            Drop a file. Runner takes it from there.
          </h1>
          <p className="mt-3 max-w-xl text-base text-[#F3F4FF]/80 md:text-lg">
            Connect Google Drive to Discord, Slack and Notion, and stop passing updates along by hand.
          </p>
          <Link
            href="/workflows"
            className="pointer-events-auto mt-6 rounded-full bg-[#FFD43B] px-9 py-4 text-lg text-[#0B0F3B] transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#F3F4FF]"
          >
            {cta}
          </Link>
        </div>
        {steps.map((s) => (
          <div key={s.title} className="flex h-[100svh] items-end px-5 pb-[8svh] md:items-center md:px-[6vw] md:pb-0">
            <div className="pointer-events-auto max-w-md rounded-3xl bg-[#0B0F3B]/85 p-6 backdrop-blur md:p-8">
              <h2 className={`${display} text-3xl font-semibold leading-tight md:text-5xl`}>{s.title}</h2>
              <p className="mt-4 text-base leading-relaxed text-[#F3F4FF]/80 md:text-lg">{s.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";
import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";

type Id = "drive" | "discord" | "slack" | "notion";
type Point = { x: number; y: number };

const NODES: Record<Id, { name: string; logo: string }> = {
  drive: { name: "Google Drive", logo: "/googleDrive.png" },
  discord: { name: "Discord", logo: "/discord.png" },
  slack: { name: "Slack", logo: "/slack.png" },
  notion: { name: "Notion", logo: "/notion.png" },
};
const TARGETS: Id[] = ["discord", "slack", "notion"];
const W = 190;
const H = 76;

const layouts = {
  wide: { box: [900, 460], start: { drive: { x: 70, y: 190 }, discord: { x: 620, y: 50 }, slack: { x: 660, y: 195 }, notion: { x: 600, y: 340 } } },
  narrow: { box: [400, 520], start: { drive: { x: 105, y: 20 }, discord: { x: 10, y: 250 }, slack: { x: 200, y: 340 }, notion: { x: 30, y: 430 } } },
} as const;

export function Playground({ display }: { display: string }) {
  const still = !!useReducedMotion();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: Id; dx: number; dy: number } | null>(null);
  const [layout, setLayout] = useState<keyof typeof layouts>("wide");
  const [pos, setPos] = useState<Record<Id, Point>>(layouts.wide.start);
  const [on, setOn] = useState<Record<string, boolean>>({ discord: true, slack: true, notion: false });
  const [run, setRun] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const apply = () => {
      const next = mq.matches ? "narrow" : "wide";
      setLayout(next);
      setPos(layouts[next].start);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const [bw, bh] = layouts[layout].box;
  const clamp = (p: Point) => ({
    x: Math.min(bw - W, Math.max(0, p.x)),
    y: Math.min(bh - H, Math.max(0, p.y)),
  });
  const toBoard = (e: PointerEvent) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());

  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toBoard(e);
    setPos((all) => ({ ...all, [d.id]: clamp({ x: p.x - d.dx, y: p.y - d.dy }) }));
  };

  const nudge = (id: Id) => (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (!step) return;
    e.preventDefault();
    setPos((all) => ({ ...all, [id]: clamp({ x: all[id].x + step[0], y: all[id].y + step[1] }) }));
  };

  const wire = (to: Id) => {
    const a = pos.drive;
    const b = pos[to];
    if (layout === "narrow") {
      const [x1, y1, x2, y2] = [a.x + W / 2, a.y + H, b.x + W / 2, b.y];
      return `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`;
    }
    const [x1, y1, x2, y2] = [a.x + W, a.y + H / 2, b.x, b.y + H / 2];
    return `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
  };

  const connected = TARGETS.filter((t) => on[t]);

  return (
    <section id="try" className="bg-[#F3F4FF] px-5 py-24 text-[#0B0F3B] md:px-[6vw] md:py-36">
      <h2 className={`${display} max-w-3xl text-5xl font-semibold leading-[0.95] md:text-7xl`}>
        Wire one up yourself
      </h2>
      <p className="mt-5 max-w-xl text-lg text-[#0B0F3B]/75">
        Drag the blocks, choose where the news should go, then run it. This is a preview, so nothing gets sent.
      </p>

      <div className="mt-10 rounded-3xl bg-[#0B0F3B] p-3 md:p-5">
        <svg
          ref={svg}
          viewBox={`0 0 ${bw} ${bh}`}
          className="mx-auto block w-full max-w-5xl select-none"
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {connected.map((t) => (
            <g key={t} fill="none" strokeWidth={4} strokeLinecap="round">
              <path d={wire(t)} stroke="#F3F4FF" strokeOpacity={0.35} strokeDasharray="2 12" />
              {run > 0 && (
                <motion.path
                  key={run}
                  d={wire(t)}
                  stroke="#FFD43B"
                  initial={{ pathLength: still ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: still ? 0 : 0.9, ease: "easeInOut" }}
                />
              )}
            </g>
          ))}
          {(Object.keys(NODES) as Id[]).map((id) => {
            const off = id !== "drive" && !on[id];
            return (
              <g
                key={id}
                transform={`translate(${pos[id].x},${pos[id].y})`}
                tabIndex={0}
                role="button"
                aria-label={`${NODES[id].name} block. Use arrow keys to move it.`}
                onKeyDown={nudge(id)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = toBoard(e);
                  drag.current = { id, dx: p.x - pos[id].x, dy: p.y - pos[id].y };
                }}
                className="cursor-grab touch-none outline-none active:cursor-grabbing [&:focus-visible>rect]:stroke-[#FFD43B] [&:focus-visible>rect]:[stroke-width:5]"
                opacity={off ? 0.4 : 1}
              >
                <rect width={W} height={H} rx={20} fill="#F3F4FF" />
                <image href={NODES[id].logo} x={16} y={18} width={40} height={40} />
                <text x={68} y={44} fontSize={19} fill="#0B0F3B">{NODES[id].name}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {TARGETS.map((t) => (
          <button
            key={t}
            aria-pressed={on[t]}
            onClick={() => {
              setOn((s) => ({ ...s, [t]: !s[t] }));
              setRun(0);
            }}
            className="rounded-full border-2 border-[#0B0F3B] px-5 py-2.5 aria-pressed:bg-[#0B0F3B] aria-pressed:text-[#F3F4FF]"
          >
            {NODES[t].name}
          </button>
        ))}
        <button
          onClick={() => setRun((n) => n + 1)}
          disabled={!connected.length}
          className="rounded-full bg-[#2432D9] px-8 py-3 text-[#F3F4FF] disabled:opacity-40 md:ml-auto"
        >
          Run workflow
        </button>
      </div>
      <p aria-live="polite" className="mt-4 min-h-6">
        {!connected.length
          ? "Choose at least one destination to run the workflow."
          : run > 0
            ? `Preview run ${run}: report.pdf would be announced in ${connected.map((t) => NODES[t].name).join(", ")}.`
            : ""}
      </p>
    </section>
  );
}

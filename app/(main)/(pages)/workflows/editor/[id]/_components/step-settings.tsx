"use client";
import { clock, DELAYS, toLocal, toUtc } from "@/lib/blocks";
import React from "react";

const field = "h-9 rounded-lg border border-input bg-background px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring";
type Change = (patch: Record<string, unknown>) => void;

export function WaitSettings({ minutes, onChange }: { minutes?: number; onChange: Change }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1.5">
        Wait for
        <select className={field} value={minutes ?? ""} onChange={(e) => onChange({ minutes: Number(e.target.value) })}>
          <option value="" disabled>
            Choose a delay
          </option>
          {DELAYS.map((d) => (
            <option key={d.minutes} value={d.minutes}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-muted-foreground">
        {minutes ? "The blocks below run after this." : "Until a delay is chosen, the blocks below run straight away."} If you
        turn the workflow off while it is waiting, they don&apos;t run.
      </p>
    </div>
  );
}

export function DigestSettings({ at, onChange }: { at?: number; onChange: Change }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1.5">
        Send once a day at
        <select
          className={field}
          value={at === undefined ? "" : toLocal(at)}
          onChange={(e) => onChange({ at: toUtc(Number(e.target.value)) })}
        >
          <option value="" disabled>
            Choose a time
          </option>
          {Array.from({ length: 48 }, (_, i) => i * 30).map((minutes) => (
            <option key={minutes} value={minutes}>
              {clock(minutes)}
            </option>
          ))}
        </select>
      </label>
      <p className="text-muted-foreground">
        Files are collected, then the blocks below run once. In their messages, &quot;File name&quot; becomes the list of
        files with links. The time is in your time zone and does not follow daylight saving changes.
      </p>
    </div>
  );
}

export function WebhookSettings({ url, onChange }: { url?: string; onChange: Change }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1.5">
        Send to this address
        <input
          type="url"
          placeholder="https://example.com/runner"
          maxLength={500}
          className={field}
          value={url ?? ""}
          onChange={(e) => onChange({ url: e.target.value.trim() })}
        />
      </label>
      {url && !url.startsWith("https://") && <p className="text-destructive">The address must start with https://</p>}
      <p className="text-muted-foreground">
        Runner sends a POST with JSON: file_name, file_link and date. Private network addresses are refused. Each send
        costs a credit.
      </p>
    </div>
  );
}

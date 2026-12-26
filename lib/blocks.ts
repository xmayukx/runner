import { describeRule } from "@/lib/engine/rules";
import type { Settings } from "@/lib/engine/graph";

export const DELAYS = [
  { minutes: 1, label: "1 minute" },
  { minutes: 5, label: "5 minutes" },
  { minutes: 15, label: "15 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 360, label: "6 hours" },
  { minutes: 1440, label: "1 day" },
];

// digest times are stored in UTC and shown in the browser's time zone
export const toUtc = (local: number) => (local + new Date().getTimezoneOffset() + 1440) % 1440;
export const toLocal = (utc: number) => (utc - new Date().getTimezoneOffset() + 1440) % 1440;
export const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The line under a block's name on the canvas, or null to show its description. */
export function blockSummary(type: string, metadata: (Settings & { folder?: { name: string } }) | undefined) {
  const set = metadata ?? {};
  if (type === "Google Drive") return set.folder ? `New files in ${set.folder.name}` : "When a new file is added";
  if (type === "Condition") return describeRule(set.rule) ?? "Click to set a rule";
  if (type === "Wait") {
    const delay = DELAYS.find((d) => d.minutes === set.minutes);
    return delay ? `Wait ${delay.label}` : "Click to set a delay";
  }
  if (type === "Daily Digest") return set.at === undefined ? "Click to set a time" : `Once a day at ${clock(toLocal(set.at))}`;
  if (type === "Custom Webhook") return set.url ? "Send file details to your address" : "Click to add an address";
  return null;
}

export const duration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

export const RESULT_LABELS: Record<string, string> = {
  waiting: "Waiting",
  sleeping: "Waiting",
  sending: "Running",
  succeeded: "Done",
  failed: "Failed",
  skipped: "Skipped",
  held: "Held",
};

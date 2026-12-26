import type { Rule } from "./rules";

// per-block settings live in the node's metadata
export type Settings = {
  rule?: Rule; // Condition
  minutes?: number; // Wait
  at?: number; // Daily Digest: minutes after midnight, UTC
  url?: string; // Custom Webhook
};
export type GraphNode = { id: string; type: string } & Settings;
export type GraphStep = GraphNode & { parents: string[] };

const TRIGGERS = new Set(["Google Drive", "Trigger"]);

function parseList(json: string | null): any[] {
  try {
    const value = JSON.parse(json || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** The Drive folder the trigger is limited to, or null for the whole Drive. */
export function watchedFolder(nodesJson: string | null): string | null {
  return parseList(nodesJson).find((n) => n.type === "Google Drive")?.data?.metadata?.folder?.id ?? null;
}

/**
 * The blocks reachable from the trigger, parents always before children.
 * Without a trigger block, the unconnected starting blocks act as one.
 * Blocks in a loop are left out.
 */
export function planSteps(nodesJson: string | null, edgesJson: string | null): GraphStep[] {
  const nodes = new Map<string, GraphNode>(
    parseList(nodesJson).map((n) => {
      const { rule, minutes, at, url } = n.data?.metadata ?? {};
      return [n.id, { id: n.id, type: n.type, rule, minutes, at, url }];
    }),
  );
  const edges = parseList(edgesJson).filter((e) => nodes.has(e.source) && nodes.has(e.target));
  const hasParent = new Set(edges.map((e) => e.target));

  let starts = [...nodes.values()].filter((n) => TRIGGERS.has(n.type)).map((n) => n.id);
  if (!starts.length) starts = [...nodes.keys()].filter((id) => !hasParent.has(id));

  const reachable = new Set(starts);
  for (const id of reachable) {
    for (const e of edges) if (e.source === id) reachable.add(e.target);
  }

  const parentsOf = (id: string) =>
    starts.includes(id)
      ? []
      : [...new Set<string>(edges.filter((e) => e.target === id && reachable.has(e.source)).map((e) => e.source))];

  const done = new Set(starts);
  const steps: GraphStep[] = [];
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const id of reachable) {
      if (done.has(id) || !parentsOf(id).every((p) => done.has(p))) continue;
      done.add(id);
      progressed = true;
      steps.push({ ...nodes.get(id)!, parents: parentsOf(id) });
    }
  }
  return steps;
}

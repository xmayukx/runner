// Ready-made workflows. Each block hangs below the one before it.
import type { Settings } from "@/lib/engine/graph";

type Block =
  | { type: "Discord" | "Slack" | "Notion"; message: string }
  | { type: "Condition" | "Wait" | "Daily Digest" | "Custom Webhook"; settings: Settings };

export type Template = { id: string; name: string; description: string; blocks: Block[] };

const MORNING = 9 * 60; // local time; converted when the workflow is created

export const TEMPLATES: Template[] = [
  {
    id: "announce",
    name: "Announce new files",
    description: "Tell your Discord server the moment a file lands in Drive.",
    blocks: [{ type: "Discord", message: "New file: {file_name}\n{file_link}" }],
  },
  {
    id: "invoices",
    name: "Send PDFs to finance",
    description: "Post only PDFs to a Slack channel, so invoices don't sit unseen.",
    blocks: [
      { type: "Condition", settings: { rule: { kind: "type_is", value: "pdf" } } },
      { type: "Slack", message: "New PDF to review: {file_name}\n{file_link}" },
    ],
  },
  {
    id: "morning",
    name: "Morning file summary",
    description: "One Slack message at 9:00 listing everything added since the last one.",
    blocks: [
      { type: "Daily Digest", settings: { at: MORNING } },
      { type: "Slack", message: "New files since the last summary:\n{file_name}" },
    ],
  },
  {
    id: "log",
    name: "Log files in Notion",
    description: "Keep a running list of uploads in a Notion database.",
    blocks: [{ type: "Notion", message: "{file_name} ({date})" }],
  },
  {
    id: "follow-up",
    name: "Remind me in an hour",
    description: "A Discord nudge an hour after a file arrives.",
    blocks: [
      { type: "Wait", settings: { minutes: 60 } },
      { type: "Discord", message: "Added an hour ago, have you looked? {file_name}\n{file_link}" },
    ],
  },
  {
    id: "forward",
    name: "Send to your own app",
    description: "Pass each file's name and link to an address you choose.",
    blocks: [{ type: "Custom Webhook", settings: {} }],
  },
];

/** The workflow fields for a template. `offset` is the browser's getTimezoneOffset(). */
export function buildTemplate(template: Template, offset: number) {
  const types = ["Google Drive", ...template.blocks.map((b) => b.type)];
  const settings = [{}, ...template.blocks.map((b) => ("settings" in b ? { ...b.settings } : {}))] as Settings[];
  for (const s of settings) if (s.at !== undefined) s.at = (((s.at + offset) % 1440) + 1440) % 1440;

  const nodes = types.map((type, i) => ({
    id: `${template.id}-${i}`,
    type,
    position: { x: 0, y: i * 150 },
    data: { title: type, type, description: "", completed: false, current: false, metadata: settings[i] },
  }));
  const edges = nodes.slice(1).map((node, i) => ({ id: `${node.id}-in`, source: nodes[i].id, target: node.id }));
  const message = (type: string) => {
    const block = template.blocks.find((b) => b.type === type);
    return block && "message" in block ? block.message : null;
  };
  const notion = message("Notion");

  return {
    name: template.name,
    description: template.description,
    nodes: JSON.stringify(nodes),
    edges: JSON.stringify(edges),
    flowPath: JSON.stringify(types.slice(1)),
    discordTemplate: message("Discord"),
    slackTemplate: message("Slack"),
    notionTemplate: notion && JSON.stringify(notion),
  };
}

import { overview } from "@/lib/overview";
import { placeStep } from "@/lib/add-step";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { queueRunsForChanges, type ChangePage } from "@/lib/engine/changes";
import { takeCredit } from "@/lib/engine/credits";
import { abandonRun, executeRun, nextWake, type Senders } from "@/lib/engine/execute";
import { planSteps } from "@/lib/engine/graph";
import { fillTemplate } from "@/lib/engine/template";
import { checkRule } from "@/lib/engine/rules";
import { folderPaths } from "@/lib/folders";
import { buildTemplate, TEMPLATES } from "@/lib/templates";
import { createFromTemplate } from "@/lib/workflows";
import { queueDigests } from "@/lib/engine/digest";
import { queueHookRun } from "@/lib/engine/hooks";
import { isPublicAddress, safePost } from "@/lib/safe-post";
import { disconnect, saveDiscord } from "@/lib/connections";
import { deleteWorkflow, duplicateWorkflow, renameWorkflow } from "@/lib/workflows";

const node = (id: string, type: string) => ({ id, type });
const edge = (source: string, target: string) => ({ source, target });
const graph = (nodes: object[], edges: object[]) => ({
  nodes: JSON.stringify(nodes),
  edges: JSON.stringify(edges),
});
const order = (g: { nodes: string; edges: string }) => planSteps(g.nodes, g.edges).map((s) => s.id);

const chain = graph(
  [node("t", "Google Drive"), node("d", "Discord"), node("s", "Slack")],
  [edge("d", "s"), edge("t", "d")], // drawn in the "wrong" order
);

let sent: string[];
let failing: Set<string>;
const send = (name: string) => async () => {
  if (failing.has(name)) throw new Error(`${name} is down`);
  sent.push(name);
};
const senders = {
  sendDiscord: send("discord"),
  sendSlack: send("slack"),
  createNotionPage: send("notion"),
  postWebhook: send("webhook"),
} as Senders;

async function makeUser(id: string, credits = "10") {
  await db.user.create({
    data: {
      clerkId: id,
      email: `${id}@example.test`,
      credits,
      drivePageToken: "1",
      driveWatchStarted: new Date("2026-01-01T00:00:00Z"),
    },
  });
  await db.discordWebhook.create({
    data: { userId: id, webhookId: id, url: `https://example.test/${id}`, name: "n", guildName: "g", guildId: "g", channelId: "c" },
  });
  await db.slack.create({
    data: { userId: id, appId: "a", authedUserId: id, authedUserToken: `t-${id}`, slackAccessToken: "x", botUserId: "b", teamId: "T", teamName: "t" },
  });
}

const makeFlow = (userId: string, g = chain, publish = true) =>
  db.workflows.create({
    data: { userId, name: "n", description: "d", publish, ...g, discordTemplate: "hi", slackTemplate: "hi", slackChannels: ["C1"] },
  });

const file = (fileId: string, createdTime = "2026-02-01T00:00:00Z", mimeType = "application/pdf") => ({
  fileId,
  file: { name: `${fileId}.pdf`, createdTime, mimeType },
});
const drive = (...changes: ChangePage["changes"] & object) => async () => ({ changes, newStartPageToken: "2" });

const queueOne = async (userId: string) => (await queueRunsForChanges(userId, drive(file("f1"))))[0];
const balance = async (id: string) => (await db.user.findUniqueOrThrow({ where: { clerkId: id } })).creditBalance;
const steps = async (runId: string) =>
  (await db.runStep.findMany({ where: { runId }, orderBy: { position: "asc" } })).map((s) => `${s.type}:${s.status}`);

beforeEach(async () => {
  sent = [];
  failing = new Set();
  await db.run.deleteMany();
  await db.workflows.deleteMany();
  await db.connections.deleteMany();
  await db.discordWebhook.deleteMany();
  await db.slack.deleteMany();
  await db.user.deleteMany();
});

describe("graph", () => {
  it("follows the path from the trigger, not the order lines were drawn", () => {
    expect(order(chain)).toEqual(["d", "s"]);
  });
  it("ignores blocks not connected to the trigger", () => {
    const g = graph(
      [node("t", "Google Drive"), node("d", "Discord"), node("x", "Slack"), node("y", "Notion")],
      [edge("t", "d"), edge("x", "y")],
    );
    expect(order(g)).toEqual(["d"]);
  });
  it("puts a merge after both of its parents and leaves loops out", () => {
    const g = graph(
      [node("t", "Trigger"), node("a", "Slack"), node("b", "Wait"), node("m", "Discord"), node("l", "AI")],
      [edge("t", "a"), edge("t", "b"), edge("a", "m"), edge("b", "m"), edge("l", "l"), edge("t", "l")],
    );
    expect(order(g).indexOf("m")).toBeGreaterThan(order(g).indexOf("b"));
    expect(order(g)).not.toContain("l");
  });
  it("copes with missing or broken data", () => {
    expect(planSteps(null, "not json")).toEqual([]);
  });
});

describe("queueing", () => {
  beforeEach(() => makeUser("a"));

  it("queues each new file once, however often Google notifies", async () => {
    await makeFlow("a");
    expect(await queueRunsForChanges("a", drive(file("f1")))).toHaveLength(1);
    await queueRunsForChanges("a", drive(file("f1")));
    expect(await db.run.count()).toBe(1);
  });
  it("ignores edits to old files, folders, deletions and unpublished workflows", async () => {
    await makeFlow("a");
    await makeFlow("a", chain, false);
    const changes = drive(
      file("old", "2025-01-01T00:00:00Z"),
      file("folder", undefined, "application/vnd.google-apps.folder"),
      { fileId: "gone", removed: true },
      file("new"),
    );
    await queueRunsForChanges("a", changes);
    expect((await db.run.findMany()).map((r) => r.triggerKey)).toEqual(["new"]);
  });
  it("reads every page and remembers where it got to", async () => {
    await makeFlow("a");
    const pages: Record<string, ChangePage> = {
      "1": { changes: [file("f1")], nextPageToken: "p2" },
      p2: { changes: [file("f2")], newStartPageToken: "9" },
    };
    expect(await queueRunsForChanges("a", async (t) => pages[t])).toHaveLength(2);
    expect((await db.user.findUniqueOrThrow({ where: { clerkId: "a" } })).drivePageToken).toBe("9");
  });
});

describe("running", () => {
  beforeEach(() => makeUser("a"));

  it("sends in order, charges once each and never sends twice", async () => {
    await makeFlow("a");
    const id = await queueOne("a");
    expect(await executeRun(id, false, senders)).toBe("succeeded");
    await executeRun(id, false, senders);
    expect(sent).toEqual(["discord", "slack"]);
    expect(await balance("a")).toBe(8);
  });
  it("retries only what failed, without charging twice", async () => {
    await makeFlow("a");
    const id = await queueOne("a");
    failing.add("slack");
    await expect(executeRun(id, false, senders)).rejects.toThrow();
    expect(await balance("a")).toBe(8);
    failing.clear();
    expect(await executeRun(id, false, senders)).toBe("succeeded");
    expect(sent).toEqual(["discord", "slack"]);
    expect(await balance("a")).toBe(8);
  });
  it("refunds after the last attempt and skips what came after the failure", async () => {
    await makeFlow("a");
    const id = await queueOne("a");
    failing.add("discord");
    await expect(executeRun(id, false, senders)).rejects.toThrow();
    expect(await executeRun(id, true, senders)).toBe("failed");
    expect(await steps(id)).toEqual(["Discord:failed", "Slack:skipped"]);
    expect(await balance("a")).toBe(10);
  });
  it("returns the credit when a job gives up", async () => {
    await makeFlow("a");
    const id = await queueOne("a");
    failing.add("discord");
    await expect(executeRun(id, false, senders)).rejects.toThrow();
    await abandonRun(id);
    await abandonRun(id);
    expect(await balance("a")).toBe(10);
    expect((await db.run.findUniqueOrThrow({ where: { id } })).status).toBe("failed");
  });
  it("records blocks that do nothing and carries on", async () => {
    await makeFlow("a", graph(
      [node("t", "Google Drive"), node("w", "Wait"), node("d", "Discord")],
      [edge("t", "w"), edge("w", "d")],
    ));
    const id = await queueOne("a");
    await executeRun(id, false, senders);
    expect(await steps(id)).toEqual(["Wait:skipped", "Discord:succeeded"]);
  });
  it("sends nothing without credits", async () => {
    await db.user.update({ where: { clerkId: "a" }, data: { credits: "0" } });
    await makeFlow("a");
    const id = await queueOne("a");
    expect(await executeRun(id, false, senders)).toBe("failed");
    expect(sent).toEqual([]);
  });
});

describe("credits and ownership", () => {
  it("cannot be overspent in parallel", async () => {
    await makeUser("a", "3");
    const results = await Promise.all(Array.from({ length: 8 }, () => takeCredit("a")));
    expect(results.filter(Boolean)).toHaveLength(3);
    expect(await balance("a")).toBe(0);
  });
  it("leaves unlimited accounts uncounted", async () => {
    await makeUser("a", "Unlimited");
    expect(await takeCredit("a")).toBe(true);
    expect(await balance("a")).toBeNull();
  });
  it("never queues another user's workflow", async () => {
    await makeUser("a");
    await makeUser("b");
    await makeFlow("b");
    expect(await queueRunsForChanges("a", drive(file("f1")))).toEqual([]);
  });
});

describe("live activity", () => {
  it("lists later steps as waiting while an earlier one is being sent", async () => {
    await makeUser("u1");
    await makeFlow("u1");
    const runId = await queueOne("u1");
    let seen: string[] = [];
    await executeRun(runId, true, { ...senders, sendDiscord: async () => void (seen = await steps(runId)) } as Senders);
    expect(seen).toEqual(["Discord:sending", "Slack:waiting"]);
  });

  it("leaves no step waiting when a run is abandoned", async () => {
    await makeUser("u1");
    await makeFlow("u1");
    const runId = await queueOne("u1");
    failing.add("discord");
    await expect(executeRun(runId, false, senders)).rejects.toThrow();
    await abandonRun(runId);
    expect((await steps(runId)).some((s) => s.endsWith(":waiting"))).toBe(false);
  });

  it("does not run a published workflow that has no blocks", async () => {
    await makeUser("u1");
    await makeFlow("u1", graph([], []));
    expect(await queueRunsForChanges("u1", drive(file("f1")))).toEqual([]);
  });
});

describe("message variables", () => {
  const info = { fileName: "Q4 plan.pdf", fileUrl: "https://x.test/1", createdAt: new Date("2026-03-04T10:00:00Z") };

  it("fills the file name, link and date", () => {
    expect(fillTemplate("{file_name} {file_link} {date} {other}", info, "Notion")).toBe(
      "Q4 plan.pdf https://x.test/1 2026-03-04 {other}",
    );
  });

  it("stops a file name from pinging a channel or expanding again", () => {
    expect(fillTemplate("{file_name}", { ...info, fileName: "<!channel> {file_link}" }, "Slack")).toBe(
      "&lt;!channel&gt; {file_link}",
    );
    expect(fillTemplate("{file_name}", { ...info, fileName: "@everyone" }, "Discord")).toBe("@\u200beveryone");
  });

  it("sends the real file name", async () => {
    await makeUser("u1");
    const flow = await makeFlow("u1");
    await db.workflows.update({ where: { id: flow.id }, data: { discordTemplate: "New: {file_name}" } });
    const runId = await queueOne("u1");
    const got: string[] = [];
    await executeRun(runId, true, { ...senders, sendDiscord: async (_: string, c: string) => void got.push(c) } as Senders);
    expect(got).toEqual(["New: f1.pdf"]);
  });
});

describe("managing workflows", () => {
  it("renames, copies as off, and deletes only for the owner", async () => {
    await makeUser("u1");
    await makeUser("u2");
    const flow = await makeFlow("u1");
    expect(await renameWorkflow("u2", flow.id, "x", "")).toBe(false);
    expect(await duplicateWorkflow("u2", flow.id)).toBe(false);
    expect(await deleteWorkflow("u2", flow.id)).toBe(false);

    expect(await renameWorkflow("u1", flow.id, "  Alerts ", "d")).toBe(true);
    await duplicateWorkflow("u1", flow.id);
    const copy = await db.workflows.findFirstOrThrow({ where: { name: "Alerts (copy)" } });
    expect([copy.publish, copy.discordTemplate, copy.nodes]).toEqual([false, "hi", flow.nodes]);

    await queueOne("u1");
    expect(await deleteWorkflow("u1", flow.id)).toBe(true);
    expect(await db.run.count({ where: { workflowId: flow.id } })).toBe(0);
  });

  it("disconnects one app for one user", async () => {
    const hook = (n: string) => ({ webhookId: n, url: `https://x.test/${n}`, name: n, guildName: "g", guildId: "g", channelId: n });
    await makeUser("u1");
    await makeUser("u2");
    await saveDiscord("u1", hook("a"));
    await disconnect("u1", "Discord");
    expect(await db.discordWebhook.count({ where: { userId: "u1" } })).toBe(0);
    expect(await db.connections.count({ where: { userId: "u1" } })).toBe(0);
    expect(await db.slack.count({ where: { userId: "u1" } })).toBe(1);
    expect(await db.discordWebhook.count({ where: { userId: "u2" } })).toBe(1);
  });
});

describe("conditions and alerts", () => {
  const gated = (rule: object) => ({
    nodes: JSON.stringify([
      { id: "t", type: "Google Drive" },
      { id: "c", type: "Condition", data: { metadata: { rule } } },
      { id: "d", type: "Discord" },
    ]),
    edges: JSON.stringify([
      { source: "t", target: "c" },
      { source: "c", target: "d" },
    ]),
  });

  const run = async (rule: object, send: Senders) => {
    await makeUser("u1");
    const flow = await makeFlow("u1");
    await db.workflows.update({ where: { id: flow.id }, data: gated(rule) });
    const runId = await queueOne("u1");
    await executeRun(runId, true, send);
    return runId;
  };

  it("matches by name and by type", () => {
    const file = { fileName: "Invoice 4.PDF", mimeType: null };
    expect(checkRule({ kind: "name_contains", value: "invoice" }, file).pass).toBe(true);
    expect(checkRule({ kind: "name_excludes", value: "invoice" }, file).pass).toBe(false);
    expect(checkRule({ kind: "type_is", value: "pdf" }, file).pass).toBe(true);
    // the recorded type wins over the extension
    expect(checkRule({ kind: "type_is", value: "pdf" }, { ...file, mimeType: "image/png" }).pass).toBe(false);
    expect(checkRule(undefined, file).pass).toBe(false);
  });

  it("stops the blocks below an unmet condition without charging or failing", async () => {
    const got: string[] = [];
    const runId = await run({ kind: "name_contains", value: "zzz" }, { ...senders, sendDiscord: async (_: string, c: string) => void got.push(c) } as Senders);
    const saved = await db.run.findUniqueOrThrow({ where: { id: runId }, include: { steps: { orderBy: { position: "asc" } } } });
    expect([saved.status, ...saved.steps.map((s) => s.status)]).toEqual(["succeeded", "skipped", "skipped"]);
    expect(got).toEqual([]);
    expect((await db.user.findUniqueOrThrow({ where: { clerkId: "u1" } })).creditBalance ?? 10).toBe(10);
  });

  it("carries on when the condition is met", async () => {
    const got: string[] = [];
    await run({ kind: "name_contains", value: "f1" }, { ...senders, sendDiscord: async (_: string, c: string) => void got.push(c) } as Senders);
    expect(got).toEqual(["hi"]);
  });

  it("alerts once when a run finally fails, and only if asked", async () => {
    await makeUser("u1");
    const flow = await makeFlow("u1");
    await db.workflows.update({ where: { id: flow.id }, data: { alertApp: "Discord" } });
    const runId = await queueOne("u1");
    const got: string[] = [];
    const send = {
      ...senders,
      sendDiscord: async (_: string, c: string) => {
        if (c === "hi") throw new Error("boom");
        got.push(c);
      },
      sendSlack: async () => {},
    } as Senders;

    await expect(executeRun(runId, false, send)).rejects.toThrow();
    expect(got).toEqual([]);
    await executeRun(runId, true, send);
    await executeRun(runId, true, send);
    expect(got).toHaveLength(1);
    expect(got[0]).toContain("Discord: boom");
  });
});

describe("folder choice", () => {
  const inFolder = (id: string, parent: string) => {
    const f = file(id);
    return { ...f, file: { ...f.file, parents: [parent] } };
  };

  it("queues only files placed in the chosen folder", async () => {
    await makeUser("u1");
    const nodes = JSON.stringify([
      { id: "t", type: "Google Drive", data: { metadata: { folder: { id: "inv", name: "Invoices" } } } },
      { id: "d", type: "Discord" },
    ]);
    const some = await makeFlow("u1", { nodes, edges: JSON.stringify([{ source: "t", target: "d" }]) });
    const all = await makeFlow("u1");
    await queueRunsForChanges("u1", drive(inFolder("a", "inv"), inFolder("b", "elsewhere")));
    const keys = async (workflowId: string) =>
      (await db.run.findMany({ where: { workflowId }, orderBy: { triggerKey: "asc" } })).map((r) => r.triggerKey);
    expect(await keys(some.id)).toEqual(["a"]);
    expect(await keys(all.id)).toEqual(["a", "b"]);
  });

  it("names folders by their path, without looping", () => {
    const raw = [
      { id: "2", name: "2026", parents: ["1"] },
      { id: "1", name: "Invoices", parents: ["root"] },
      { id: "x", name: "A", parents: ["y"] },
      { id: "y", name: "B", parents: ["x"] },
    ];
    expect(folderPaths(raw).map((f) => f.name)).toEqual(["A / B", "B / A", "Invoices", "Invoices / 2026"].sort());
  });
});

// trigger -> one control block -> Discord
const through = (type: string, metadata: object, trigger: object = {}) => ({
  nodes: JSON.stringify([
    { id: "t", type: "Google Drive", data: { metadata: trigger } },
    { id: "m", type, data: { metadata } },
    { id: "d", type: "Discord" },
  ]),
  edges: JSON.stringify([
    { source: "t", target: "m" },
    { source: "m", target: "d" },
  ]),
});
const recorder = () => {
  const got: string[] = [];
  return { got, send: { ...senders, sendDiscord: async (_: string, c: string) => void got.push(c) } as Senders };
};
const statuses = async (runId: string) =>
  (await db.runStep.findMany({ where: { runId }, orderBy: { position: "asc" } })).map((s) => s.status);
const wakeNow = (runId: string) =>
  db.runStep.updateMany({ where: { runId, status: "sleeping" }, data: { detail: new Date(0).toISOString() } });

describe("waiting", () => {
  const start = async () => {
    await makeUser("u1");
    const flow = await makeFlow("u1", through("Wait", { minutes: 5 }));
    return { flow, runId: await queueOne("u1") };
  };

  it("sends nothing until the delay is over, then sends once", async () => {
    const { runId } = await start();
    const { got, send } = recorder();
    expect(await executeRun(runId, true, send)).toBe("sleeping");
    expect(await executeRun(runId, true, send)).toBe("sleeping");
    expect(got).toEqual([]);
    expect(Date.parse(await nextWake(runId))).toBeGreaterThan(Date.now() + 4 * 60_000);
    await wakeNow(runId);
    expect(await executeRun(runId, true, send)).toBe("succeeded");
    expect(got).toEqual(["hi"]);
  });

  it("drops the send if the workflow was turned off meanwhile", async () => {
    const { flow, runId } = await start();
    const { got, send } = recorder();
    await executeRun(runId, true, send);
    await db.workflows.update({ where: { id: flow.id }, data: { publish: false } });
    await wakeNow(runId);
    await executeRun(runId, true, send);
    expect(await statuses(runId)).toEqual(["skipped", "skipped"]);
    expect(got).toEqual([]);
  });
});

describe("daily digest", () => {
  const nine = new Date("2026-03-01T09:00:10Z");

  it("holds files, then sends them together once", async () => {
    await makeUser("u1");
    await makeFlow("u1", through("Daily Digest", { at: 540 }));
    await db.workflows.updateMany({ data: { discordTemplate: "{file_name}" } });
    await queueRunsForChanges("u1", drive(file("a"), file("b")));
    const ids = (await db.run.findMany({ orderBy: { triggerKey: "asc" } })).map((r) => r.id);
    const { got, send } = recorder();
    for (const id of ids) await executeRun(id, true, send);
    expect(await statuses(ids[0])).toEqual(["held", "skipped"]);
    expect(await queueDigests(new Date("2026-03-01T08:00:00Z"))).toEqual([]);

    const [digest] = await queueDigests(nine);
    expect(await queueDigests(nine)).toHaveLength(1); // still the same unstarted run
    await executeRun(digest.id, true, send);
    expect(got).toEqual(["a.pdf\nb.pdf"]);
    expect(await statuses(digest.id)).toEqual(["succeeded"]);
    expect(await queueDigests(new Date("2026-03-02T09:00:00Z"))).toEqual([]);
  });
});

describe("webhooks", () => {
  const key = "secret-key";

  it("starts a run only with the right key, while on", async () => {
    await makeUser("u1");
    const flow = await makeFlow("u1", through("Condition", {}, { hookKey: key }));
    expect((await queueHookRun(flow.id, "wrong", {})).status).toBe(404);
    expect((await queueHookRun("nope", key, {})).status).toBe(404);

    expect((await queueHookRun(flow.id, key, { name: "x.pdf", url: "javascript:alert(1)", id: "1" })).status).toBe(202);
    await queueHookRun(flow.id, key, { id: "1" });
    const runs = await db.run.findMany();
    expect(runs.map((r) => [r.fileName, r.fileUrl])).toEqual([["x.pdf", null]]);

    await db.workflows.update({ where: { id: flow.id }, data: { publish: false } });
    expect((await queueHookRun(flow.id, key, {})).status).toBe(409);
  });

  it("does not copy the secret link to a duplicate", async () => {
    await makeUser("u1");
    const flow = await makeFlow("u1", through("Condition", {}, { hookKey: key }));
    await duplicateWorkflow("u1", flow.id);
    const copy = await db.workflows.findFirstOrThrow({ where: { id: { not: flow.id } } });
    expect(copy.nodes).not.toContain(key);
  });

  it("refuses to post to private addresses", async () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "100.100.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "2002:7f00:1::"])
      expect([a, isPublicAddress(a)]).toEqual([a, false]);
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    expect(isPublicAddress("2606:4700::1111")).toBe(true);
    for (const url of ["http://example.com", "https://127.0.0.1/", "https://[::1]/", "https://localhost/", "https://2130706433/", "ftp://x"])
      await expect(safePost(url, {})).rejects.toThrow();
  });
});

describe("templates", () => {
  it("builds each one as a chain the engine can run", () => {
    for (const template of TEMPLATES) {
      const flow = buildTemplate(template, 0);
      expect(planSteps(flow.nodes, flow.edges).map((s) => s.type)).toEqual(template.blocks.map((b) => b.type));
    }
  });

  it("stores the digest time in UTC without changing the template", () => {
    const morning = TEMPLATES.find((t) => t.id === "morning")!;
    const at = () => planSteps(buildTemplate(morning, -330).nodes, buildTemplate(morning, -330).edges)[0].at;
    expect([at(), at()]).toEqual([210, 210]); // 9:00 in India
  });

  it("creates a switched-off workflow for the user", async () => {
    await makeUser("u1");
    const id = await createFromTemplate("u1", "announce", 0);
    const flow = await db.workflows.findUniqueOrThrow({ where: { id: id! } });
    expect([flow.userId, flow.publish, flow.discordTemplate?.startsWith("New file")]).toEqual(["u1", false, true]);
    expect(await createFromTemplate("u1", "nope", 0)).toBeNull();
  });
});

describe("adding a step by tapping", () => {
  const node = (id: string, type: string, y: number) => ({ id, type, position: { x: 0, y } });
  const nodes = [node("a", "Google Drive", 0), node("b", "Condition", 160), node("c", "Slack", 320)];
  const edges = [{ source: "a", target: "b" }, { source: "b", target: "c" }];

  it("goes under the lowest free block", () => {
    expect(placeStep(nodes, edges)).toEqual({ parentId: "c", position: { x: 0, y: 480 } });
    expect(placeStep(nodes, edges, "a").parentId).toBe("c");
  });
  it("branches beside what a condition already has", () => {
    expect(placeStep(nodes, edges, "b")).toEqual({ parentId: "b", position: { x: 320, y: 320 } });
  });
  it("starts an empty canvas", () => {
    expect(placeStep([], [])).toEqual({ parentId: undefined, position: { x: 0, y: 0 } });
  });
});

describe("dashboard overview", () => {
  it("lists what needs attention, for this user only", async () => {
    await db.user.create({ data: { clerkId: "dash", email: "dash@example.com", credits: "0", creditBalance: 0 } });
    const flow = await db.workflows.create({ data: { userId: "dash", name: "W", description: "", publish: true } });
    await db.run.create({
      data: {
        workflowId: flow.id,
        userId: "dash",
        triggerKey: "f1",
        fileName: "a.pdf",
        status: "failed",
        steps: { create: [{ nodeId: "n", type: "Slack", position: 0, status: "failed", detail: "channel_not_found" }] },
      },
    });

    const data = await overview("dash");
    expect(data.problems.map((p) => p.title)).toEqual([
      "Runner is not listening to your Drive",
      "You are out of credits",
      "a.pdf did not get through",
    ]);
    expect(data.problems[2].text).toBe("Slack: channel_not_found");
    expect(data.stats).toMatchObject({ files: 1, sent: 0, rate: 0, on: 1 });
    expect(data.setup?.map((s) => s.done)).toEqual([false, true, true, false]);
    expect((await overview("someone-else")).recent).toEqual([]);
  });
});

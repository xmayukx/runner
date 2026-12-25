import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { queueRunsForChanges, type ChangePage } from "@/lib/engine/changes";
import { takeCredit } from "@/lib/engine/credits";
import { abandonRun, executeRun, type Senders } from "@/lib/engine/execute";
import { planSteps } from "@/lib/engine/graph";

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

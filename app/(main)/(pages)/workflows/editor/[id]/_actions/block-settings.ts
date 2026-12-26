"use server";

import { revalidatePath } from "next/cache";

import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { returnCredit, takeCredit } from "@/lib/engine/credits";
import { readTemplate } from "@/lib/engine/execute";
import { readiness } from "@/lib/engine/readiness";
import { SAMPLE_FILE } from "@/lib/engine/template";
import { inngest } from "@/lib/inngest";
import { postWebhook } from "@/lib/integrations";
import { requireUserId } from "@/lib/session";

/** What a block's settings panel shows. No credentials leave the server. */
export async function getBlockSettings(workflowId: string, type: "Discord" | "Slack" | "Notion") {
  const userId = await requireUserId();
  const flow = await db.workflows.findFirst({ where: { id: workflowId, userId } });
  if (!flow) return null;

  if (type === "Discord") {
    const hook = await db.discordWebhook.findFirst({ where: { userId }, select: { name: true, guildName: true } });
    return { target: hook && `${hook.name} in ${hook.guildName}`, message: flow.discordTemplate ?? "", channels: [] };
  }
  if (type === "Slack") {
    const slack = await db.slack.findFirst({ where: { userId }, select: { teamName: true } });
    return { target: slack?.teamName ?? null, message: flow.slackTemplate ?? "", channels: flow.slackChannels };
  }
  const notion = await db.notion.findFirst({ where: { userId }, select: { workspaceName: true } });
  return {
    target: notion?.workspaceName ?? null,
    message: flow.notionTemplate ? readTemplate(flow.notionTemplate) : "",
    channels: [],
  };
}

/** Runs the workflow once for a made-up file. Messages are really sent. */
export async function onTestRun(workflowId: string) {
  const userId = await requireUserId();
  const flow = await db.workflows.findFirst({ where: { id: workflowId, userId } });
  if (!flow) return { ok: false, message: "Workflow not found" };
  const { ready, missing } = await readiness(userId, flow);
  if (!ready) return { ok: false, message: missing.join(". ") };

  const run = await db.run.create({
    data: { workflowId, userId, triggerKey: `test-${randomUUID()}`, ...SAMPLE_FILE, mimeType: "application/pdf" },
  });
  try {
    await inngest.send({ id: run.id, name: "run/requested", data: { runId: run.id, userId } });
  } catch (error) {
    console.error("Test run not queued", error instanceof Error ? error.message : error);
    await db.run.delete({ where: { id: run.id } });
    return { ok: false, message: "Could not start the test run. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Watch the blocks, or open Runs" };
}

/** Sends made-up file details to an address. Costs a credit, like any send. */
export async function onTestWebhook(url: string) {
  const userId = await requireUserId();
  if (!url.startsWith("https://")) return { ok: false, message: "The address must start with https://" };
  if (!(await takeCredit(userId))) return { ok: false, message: "No credits left" };
  try {
    revalidatePath("/", "layout");
    await postWebhook(url, {
      file_name: SAMPLE_FILE.fileName,
      file_link: SAMPLE_FILE.fileUrl,
      date: new Date().toISOString(),
    });
    return { ok: true, message: "Your address accepted it" };
  } catch (error) {
    await returnCredit(userId);
    return { ok: false, message: error instanceof Error ? error.message.slice(0, 200) : "Not sent" };
  }
}

import { NextResponse } from "next/server";
import { queueHookRun } from "@/lib/engine/hooks";
import { inngest } from "@/lib/inngest";

const MAX_BODY = 10_000;

export async function POST(req: Request, { params }: { params: Promise<{ workflowId: string }> }) {
  const reply = (status: number, message: string) => NextResponse.json({ message }, { status });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return reply(413, "Body too large");
  const raw = await req.text();
  if (raw.length > MAX_BODY) return reply(413, "Body too large");

  let body: unknown = {};
  try {
    if (raw.trim()) body = JSON.parse(raw);
  } catch {
    return reply(400, "The body must be JSON");
  }

  const key = new URL(req.url).searchParams.get("key") ?? "";
  const { status, message, run } = await queueHookRun((await params).workflowId, key, body);
  if (run) {
    try {
      await inngest.send({ id: run.id, name: "run/requested", data: { runId: run.id, userId: run.userId } });
    } catch (error) {
      console.error("Hook run not queued", error instanceof Error ? error.message : error);
      // the run stays queued; calling again with the same id retries it
      return reply(503, "Could not start. Try again.");
    }
  }
  return reply(status, message);
}

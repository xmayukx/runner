import { actionFor, senders } from "./execute";
import { planSteps } from "./graph";
import { describeRule } from "./rules";

type Flow = Parameters<typeof actionFor>[2] & { nodes: string | null; edges: string | null };

/** Whether turning this workflow on would do anything, and what is still missing. */
export async function readiness(userId: string, flow: Flow) {
  const steps = planSteps(flow.nodes, flow.edges);
  const missing: string[] = [];
  let ready = 0;
  for (const step of steps) {
    // a condition sends nothing, so it never counts towards being ready
    if (step.type === "Condition") {
      if (!describeRule(step.rule)) missing.push("Condition: No rule set");
      continue;
    }
    if (step.type === "Wait") {
      if (!step.minutes) missing.push("Wait: No delay set");
      continue;
    }
    if (step.type === "Daily Digest") {
      if (step.at === undefined) missing.push("Daily Digest: No time set");
      continue;
    }
    const action = await actionFor(step.type, userId, flow, senders, undefined, step);
    if (typeof action === "string") missing.push(`${step.type}: ${action}`);
    else ready++;
  }
  if (!steps.length) missing.push("Connect at least one app block to Google Drive");
  return { ready, missing };
}

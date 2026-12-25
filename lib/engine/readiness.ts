import { actionFor, senders } from "./execute";
import { planSteps } from "./graph";

type Flow = Parameters<typeof actionFor>[2] & { nodes: string | null; edges: string | null };

/** Whether turning this workflow on would do anything, and what is still missing. */
export async function readiness(userId: string, flow: Flow) {
  const steps = planSteps(flow.nodes, flow.edges);
  const missing: string[] = [];
  let ready = 0;
  for (const step of steps) {
    const action = await actionFor(step.type, userId, flow, senders);
    if (typeof action === "string") missing.push(`${step.type}: ${action}`);
    else ready++;
  }
  if (!steps.length) missing.push("Connect at least one app block to Google Drive");
  return { ready, missing };
}

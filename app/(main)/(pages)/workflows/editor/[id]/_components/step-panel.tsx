"use client";
import type { ActivityRun } from "@/components/activity/use-activity";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { duration, RESULT_LABELS } from "@/lib/blocks";
import { EditorCanvasDefaultCardTypes } from "@/lib/constants";
import { checkRule, describeRule } from "@/lib/engine/rules";
import { SAMPLE_FILE } from "@/lib/engine/template";
import type { EditorCanvasTypes, EditorNodeType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Trash2, X } from "lucide-react";
import React, { useState } from "react";
import { onTestWebhook } from "../_actions/block-settings";
import AlertSetting from "./alert-setting";
import BlockSettings from "./block-settings";
import ConditionSettings from "./condition-settings";
import DriveSettings from "./drive-settings";
import EditorCanvasIconHelper from "./editor-canvas-card-icon-helper";
import HookLink from "./hook-link";
import { DigestSettings, WaitSettings, WebhookSettings } from "./step-settings";

// only the blocks the run engine can carry out
const WORKING = ["Google Drive", "Condition", "Wait", "Daily Digest", "Discord", "Slack", "Notion", "Custom Webhook"] as const;

type Props = {
  workflowId: string;
  nodes: EditorNodeType[];
  selected?: EditorNodeType;
  adding: boolean;
  runs: ActivityRun[];
  onAdd: (type: EditorCanvasTypes) => void;
  onClose: () => void;
  onRemove: (nodeId: string) => void;
  onSettingChange: (nodeId: string, patch: Record<string, unknown>) => void;
  onMessageSaved: (type: string, message: string) => void;
};

/** Beside the canvas on wide screens; a sheet under it on phones. */
export default function StepPanel(props: Props) {
  const { nodes, selected, adding } = props;
  const open = adding || !!selected;
  return (
    <aside
      aria-label={adding ? "Add a step" : selected ? "Step details" : "Workflow"}
      className={cn(
        "flex shrink-0 flex-col overflow-y-auto border-t bg-side p-4 max-md:max-h-[55%] max-md:rounded-t-2xl md:w-[340px] md:border-l md:border-t-0",
        !open && "max-md:hidden",
      )}
    >
      {adding || !nodes.length ? (
        <AddStep {...props} />
      ) : selected ? (
        <Details key={selected.id} {...props} selected={selected} />
      ) : (
        <>
          <h2 className="font-semibold">This workflow</h2>
          <p className="text-sm text-muted-foreground">Select a block to set it up.</p>
          <AlertSetting workflowId={props.workflowId} />
        </>
      )}
    </aside>
  );
}

function Heading({ title, kicker, onClose }: { title: string; kicker: string; onClose?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-2 pb-3">
      <div>
        <p className="text-xs text-muted-foreground">{kicker}</p>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {onClose && (
        <button onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

function AddStep({ nodes, onAdd, onClose }: Props) {
  const blocks = WORKING.filter((name) => EditorCanvasDefaultCardTypes[name].type === (nodes.length ? "Action" : "Trigger"));
  return (
    <>
      <Heading title={nodes.length ? "Add a step" : "Start here"} kicker={nodes.length ? "Tap a block, or drag it on" : "Every workflow begins with a new file"} onClose={nodes.length ? onClose : undefined} />
      <ul className="flex flex-col gap-2">
        {blocks.map((name) => (
          <li key={name}>
            <button
              draggable
              onClick={() => onAdd(name)}
              onDragStart={(event) => {
                event.dataTransfer.setData("application/reactflow", name);
                event.dataTransfer.effectAllowed = "move";
              }}
              className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left hover:border-input"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-input bg-accent">
                <EditorCanvasIconHelper type={name as EditorCanvasTypes} />
              </span>
              <span>
                <span className="block text-sm font-medium">{name}</span>
                <span className="block text-xs text-muted-foreground">{EditorCanvasDefaultCardTypes[name].description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Details(props: Props & { selected: EditorNodeType }) {
  const { selected, nodes, runs, onClose, onRemove } = props;
  const [tab, setTab] = useState<"settings" | "last">("settings");
  const title = selected.data.title;
  const last = runs.find((r) => r.steps.some((s) => s.nodeId === selected.id));
  const step = last?.steps.find((s) => s.nodeId === selected.id);

  return (
    <>
      <Heading title={title} kicker={`Step ${nodes.findIndex((n) => n.id === selected.id) + 1} of ${nodes.length}`} onClose={onClose} />
      <div role="tablist" className="mb-4 grid shrink-0 grid-cols-2 gap-1 rounded-lg border p-1 text-sm">
        {(["settings", "last"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn("h-8 rounded-md text-muted-foreground", tab === t && "bg-accent font-medium text-foreground")}
          >
            {t === "settings" ? "Settings" : "Last run"}
          </button>
        ))}
      </div>

      {/* kept mounted so unsaved text survives a look at the last run */}
      <div className={cn(tab !== "settings" && "hidden")}>
        <Settings {...props} />
      </div>
      {tab === "last" && (
        <div className="flex flex-col gap-2 text-sm">
          {!last ? (
            <p className="text-muted-foreground">No run has reached this block yet.</p>
          ) : (
            <>
              <p className={cn("font-medium", step?.status === "failed" && "text-destructive")}>
                {step ? (RESULT_LABELS[step.status] ?? step.status) : "Done"}
                {step?.durationMs != null && ` in ${duration(step.durationMs)}`}
              </p>
              {step?.detail && (
                <p className="rounded-lg border bg-background p-3">
                  {step.status === "sleeping" ? `Continues at ${new Date(step.detail).toLocaleString("en-GB")}` : step.detail}
                </p>
              )}
              <p className="text-muted-foreground">
                {last.fileName}, {new Date(last.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </>
          )}
        </div>
      )}

      <button
        onClick={() => onRemove(selected.id)}
        className="mt-6 flex items-center gap-2 self-start text-sm text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-4" />
        Remove block
      </button>
    </>
  );
}

function Settings({ workflowId, nodes, selected, onSettingChange, onMessageSaved }: Props & { selected: EditorNodeType }) {
  // read from `nodes`: the selection is a copy taken when the block was clicked
  const settings = nodes.find((n) => n.id === selected.id)?.data.metadata;
  const change = (patch: Record<string, unknown>) => onSettingChange(selected.id, patch);
  const title = selected.data.title;

  if (title === "Google Drive")
    return (
      <>
        <DriveSettings folder={settings?.folder} onChange={(folder) => change({ folder })} />
        <HookLink workflowId={workflowId} hookKey={settings?.hookKey} onChange={(hookKey) => change({ hookKey })} />
      </>
    );
  if (title === "Condition")
    return (
      <>
        <ConditionSettings rule={settings?.rule} onChange={(rule) => change({ rule })} />
        <TestButton
          disabled={!describeRule(settings?.rule)}
          run={async () => {
            const { pass } = checkRule(settings?.rule, { ...SAMPLE_FILE, mimeType: "application/pdf" });
            return { ok: pass, message: `${SAMPLE_FILE.fileName} ${pass ? "would continue" : "would stop here"}` };
          }}
        />
      </>
    );
  if (title === "Wait") return <WaitSettings minutes={settings?.minutes} onChange={change} />;
  if (title === "Daily Digest") return <DigestSettings at={settings?.at} onChange={change} />;
  if (title === "Custom Webhook")
    return (
      <>
        <WebhookSettings url={settings?.url} onChange={change} />
        <TestButton disabled={!settings?.url?.startsWith("https://")} run={() => onTestWebhook(settings!.url!)} />
      </>
    );
  if (title === "Discord" || title === "Slack" || title === "Notion")
    return <BlockSettings workflowId={workflowId} type={title} onSaved={(message) => onMessageSaved(title, message)} />;
  return <p className="text-sm text-muted-foreground">This block does not do anything yet.</p>;
}

function TestButton({ disabled, run }: { disabled: boolean; run: () => Promise<{ ok: boolean; message: string }> }) {
  const [busy, setBusy] = useState(false);
  const test = async () => {
    setBusy(true);
    const result = await run().catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
    toast({ title: result.message });
    setBusy(false);
  };
  return (
    <Button variant="outline" className="mt-4 self-start" disabled={disabled || busy} onClick={test}>
      {busy ? "Testing" : "Test this step"}
    </Button>
  );
}

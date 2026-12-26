"use client";
import ActivityFeed, { ListeningStatus } from "@/components/activity/activity-feed";
import type { Activity } from "@/components/activity/use-activity";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditorCanvasDefaultCardTypes } from "@/lib/constants";
import { EditorCanvasTypes, EditorNodeType } from "@/lib/types";
import { useEditor } from "@/providers/editor-provider";
import { X } from "lucide-react";
import React from "react";
import AlertSetting from "./alert-setting";
import BlockSettings from "./block-settings";
import ConditionSettings from "./condition-settings";
import DriveSettings from "./drive-settings";
import HookLink from "./hook-link";
import { DigestSettings, WaitSettings, WebhookSettings } from "./step-settings";
import EditorCanvasIconHelper from "./editor-canvas-card-icon-helper";

type Props = {
  workflowId: string;
  nodes: EditorNodeType[];
  activity: Activity | null;
  activityError: boolean;
  onCloseSettings: () => void;
  onSettingChange: (nodeId: string, patch: Record<string, unknown>) => void;
};

// only the blocks the run engine can carry out
const WORKING = ["Google Drive", "Condition", "Wait", "Daily Digest", "Discord", "Slack", "Notion", "Custom Webhook"] as const;

export default function EditorCanvasSidebar({ workflowId, nodes, activity, activityError, onCloseSettings, onSettingChange }: Props) {
  const { state } = useEditor();
  const selected = state.editor.selectedNode;
  // read from `nodes`: the selection is a copy taken when the block was clicked
  const settings = nodes.find((n) => n.id === selected.id)?.data.metadata;

  const blocks = WORKING.filter(
    (name) => EditorCanvasDefaultCardTypes[name].type === (nodes.length ? "Action" : "Trigger"),
  );

  return (
    <aside className="relative flex h-full min-h-0 flex-col">
      <Tabs defaultValue="activity" className="flex min-h-0 flex-1 flex-col">
        <div className="border-b p-3">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="blocks">Blocks</TabsTrigger>
          </TabsList>
          <div className="px-1 pt-2.5">
            <ListeningStatus data={activity} />
          </div>
        </div>
        <TabsContent value="activity" className="mt-0 min-h-0 flex-1 overflow-y-auto p-3">
          <ActivityFeed data={activity} error={activityError} />
        </TabsContent>
        <TabsContent value="blocks" className="mt-0 min-h-0 flex-1 overflow-y-auto p-3">
          <p className="pb-2 text-xs text-muted-foreground">
            {nodes.length ? "Drag a block onto the canvas" : "Start by dragging Google Drive onto the canvas"}
          </p>
          <ul className="flex flex-col gap-2">
            {blocks.map((name) => (
              <li
                key={name}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData("application/reactflow", name);
                  event.dataTransfer.effectAllowed = "move";
                }}
                className="flex cursor-grab items-center gap-3 rounded-xl border bg-card p-3 hover:border-input"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-input bg-accent">
                  <EditorCanvasIconHelper type={name as EditorCanvasTypes} />
                </span>
                <span>
                  <span className="block text-sm font-medium">{name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {EditorCanvasDefaultCardTypes[name].description}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <AlertSetting workflowId={workflowId} />
        </TabsContent>
      </Tabs>

      {selected.id && (
        <div className="absolute inset-0 z-20 overflow-y-auto bg-side p-3">
          <div className="flex items-center justify-between pb-2">
            <p className="font-semibold">{selected.data.title} settings</p>
            <button
              onClick={onCloseSettings}
              aria-label="Close settings"
              className="grid size-8 place-items-center rounded-lg border text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
          {selected.data.title === "Google Drive" ? (
            <>
              <DriveSettings
                key={selected.id}
                folder={settings?.folder}
                onChange={(folder) => onSettingChange(selected.id, { folder })}
              />
              <HookLink
                workflowId={workflowId}
                hookKey={settings?.hookKey}
                onChange={(hookKey) => onSettingChange(selected.id, { hookKey })}
              />
            </>
          ) : selected.data.title === "Condition" ? (
            <ConditionSettings
              rule={settings?.rule}
              onChange={(rule) => onSettingChange(selected.id, { rule })}
            />
          ) : selected.data.title === "Wait" ? (
            <WaitSettings minutes={settings?.minutes} onChange={(patch) => onSettingChange(selected.id, patch)} />
          ) : selected.data.title === "Daily Digest" ? (
            <DigestSettings at={settings?.at} onChange={(patch) => onSettingChange(selected.id, patch)} />
          ) : selected.data.title === "Custom Webhook" ? (
            <WebhookSettings url={settings?.url} onChange={(patch) => onSettingChange(selected.id, patch)} />
          ) : ["Discord", "Slack", "Notion"].includes(selected.data.title) ? (
            <BlockSettings
              key={selected.data.title}
              workflowId={workflowId}
              type={selected.data.title as "Discord" | "Slack" | "Notion"}
            />
          ) : (
            <p className="text-sm text-muted-foreground">This block does not do anything yet.</p>
          )}
        </div>
      )}
    </aside>
  );
}

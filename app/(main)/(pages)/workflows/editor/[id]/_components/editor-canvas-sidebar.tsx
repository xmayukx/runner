"use client";
import ActivityFeed, { ListeningStatus } from "@/components/activity/activity-feed";
import type { Activity } from "@/components/activity/use-activity";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CONNECTIONS, EditorCanvasDefaultCardTypes } from "@/lib/constants";
import { fetchBotSlackChannels, onConnections, onDragStart } from "@/lib/editor-utils";
import { EditorCanvasTypes, EditorNodeType } from "@/lib/types";
import { useNodeConnections } from "@/providers/connection-provider";
import { useEditor } from "@/providers/editor-provider";
import { useRunnerStore } from "@/store/store";
import { X } from "lucide-react";
import React, { useEffect } from "react";
import EditorCanvasIconHelper from "./editor-canvas-card-icon-helper";
import RenderConnectionAccordion from "./render-connection-accordion";
import RenderOutputAccordion from "./render-output-accordion";

type Props = {
  nodes: EditorNodeType[];
  activity: Activity | null;
  activityError: boolean;
  onCloseSettings: () => void;
};

// only the blocks the run engine can carry out
const WORKING = ["Google Drive", "Discord", "Slack", "Notion"] as const;

export default function EditorCanvasSidebar({ nodes, activity, activityError, onCloseSettings }: Props) {
  const { state } = useEditor();
  const { nodeConnection } = useNodeConnections();
  const { googleFile, setSlackChannels } = useRunnerStore();
  const selected = state.editor.selectedNode;

  useEffect(() => {
    if (state) onConnections(nodeConnection, state, googleFile);
  }, [state]);

  useEffect(() => {
    if (nodeConnection.slackNode.slackAccessToken) fetchBotSlackChannels(setSlackChannels);
  }, [nodeConnection]);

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
                onDragStart={(event) => onDragStart(event, name as EditorCanvasTypes)}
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
          <Accordion type="multiple" defaultValue={["message"]}>
            <AccordionItem value="account">
              <AccordionTrigger className="!no-underline">Accounts</AccordionTrigger>
              <AccordionContent>
                {CONNECTIONS.map((connection) => (
                  <div key={connection.title}>
                    <RenderConnectionAccordion connection={connection} state={state} />
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="message">
              <AccordionTrigger className="!no-underline">Message</AccordionTrigger>
              <AccordionContent>
                <RenderOutputAccordion state={state} nodeConnection={nodeConnection} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}
    </aside>
  );
}

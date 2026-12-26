"use client";
import { blockSummary, duration, RESULT_LABELS } from "@/lib/blocks";
import { EditorCanvasDefaultCardTypes } from "@/lib/constants";
import { EditorCanvasCardType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useEditor } from "@/providers/editor-provider";
import { Position, useNodeId } from "@xyflow/react";
import React, { useContext } from "react";
import { BlockInfo } from "./activity-context";
import CustomHandle from "./custom-handle";
import EditorCanvasIconHelper from "./editor-canvas-card-icon-helper";

const KIND: Record<string, string> = {
  "Google Drive": "Trigger",
  Condition: "Check",
  Wait: "Delay",
  "Daily Digest": "Schedule",
};

function EditorCanvasCardSingle({ data }: { data: EditorCanvasCardType }) {
  const { dispatch, state } = useEditor();
  const nodeId = useNodeId()!;
  const { results, messages } = useContext(BlockInfo);
  const result = results[nodeId];
  const status = result?.status;
  const selected = state.editor.selectedNode.id === nodeId;
  const summary =
    blockSummary(data.type, data.metadata) ??
    (data.type in messages ? messages[data.type] || "Click to write a message" : null) ??
    (data.description || EditorCanvasDefaultCardTypes[data.type]?.description);

  return (
    <>
      {data.type !== "Trigger" && data.type !== "Google Drive" && (
        <CustomHandle type="target" position={Position.Top} style={{ zIndex: 100 }} />
      )}
      <div
        onClick={(e) => {
          e.stopPropagation();
          const val = state.editor.elements.find((node) => node.id === nodeId);
          if (val) dispatch({ type: "SELECT_ELEMENT", payload: { element: val } });
        }}
        className={cn(
          "w-[280px] overflow-hidden rounded-xl border bg-card text-left shadow-xl shadow-black/40 hover:border-input",
          selected && "border-primary ring-1 ring-primary",
          status === "failed" && "border-destructive",
          status === "sending" && "border-foreground ring-4 ring-foreground/10",
        )}
      >
        <div className="flex items-center gap-3 bg-accent px-3 py-2.5">
          <span className="grid size-8 shrink-0 place-items-center [&>svg]:size-5">
            <EditorCanvasIconHelper type={data.type} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">{KIND[data.type] ?? "Send"}</span>
            <span className="block truncate text-sm font-semibold">{data.title}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">{summary}</span>
          {status && (
            <span className={cn("shrink-0", status === "succeeded" && "text-success", status === "failed" && "text-destructive")}>
              {RESULT_LABELS[status] ?? status}
              {result.durationMs !== null && ` · ${duration(result.durationMs)}`}
            </span>
          )}
        </div>
      </div>
      <CustomHandle type="source" position={Position.Bottom} id="a" />
    </>
  );
}

export default EditorCanvasCardSingle;

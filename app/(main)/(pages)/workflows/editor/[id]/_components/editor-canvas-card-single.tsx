"use client";
import { describeRule } from "@/lib/engine/rules";
import { EditorCanvasCardType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useEditor } from "@/providers/editor-provider";
import { Position, useNodeId } from "@xyflow/react";
import React, { useContext } from "react";
import { NodeStatus } from "./activity-context";
import CustomHandle from "./custom-handle";
import EditorCanvasIconHelper from "./editor-canvas-card-icon-helper";

function EditorCanvasCardSingle({ data }: { data: EditorCanvasCardType }) {
  const { dispatch, state } = useEditor();
  const nodeId = useNodeId()!;
  const status = useContext(NodeStatus)[nodeId];
  const selected = state.editor.selectedNode.id === nodeId;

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
          "flex w-[280px] items-center gap-3 rounded-2xl border bg-card p-3 text-left shadow-xl shadow-black/40 hover:border-input",
          selected && "border-primary",
          status === "succeeded" && "border-success",
          status === "failed" && "border-destructive",
          status === "sending" && "border-sun ring-4 ring-sun/20",
        )}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-input bg-accent">
          <EditorCanvasIconHelper type={data.type} />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{data.title}</span>
          <span className="block text-xs text-muted-foreground">
            {data.type === "Google Drive"
              ? data.metadata?.folder
                ? `New files in ${data.metadata.folder.name}`
                : "When a new file is added"
              : data.type === "Condition"
                ? (describeRule(data.metadata?.rule) ?? "Click to set a rule")
                : data.description}
          </span>
        </span>
      </div>
      <CustomHandle type="source" position={Position.Bottom} id="a" />
    </>
  );
}

export default EditorCanvasCardSingle;

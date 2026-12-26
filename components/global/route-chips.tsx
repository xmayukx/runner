import EditorCanvasIconHelper from "@/app/(main)/(pages)/workflows/editor/[id]/_components/editor-canvas-card-icon-helper";
import type { EditorCanvasTypes } from "@/lib/types";
import React from "react";

/** The blocks of a workflow, in order. */
export default function RouteChips({ types }: { types: string[] }) {
  return (
    <ol aria-label="Blocks" className="flex flex-wrap items-center gap-y-2">
      {types.map((type, i) => (
        <li key={`${type}-${i}`} className="flex items-center">
          {i > 0 && <span aria-hidden className="h-px w-4 bg-input" />}
          <span className="flex items-center gap-1.5 rounded-lg border border-input bg-accent px-2 py-1 text-xs [&>svg]:size-3.5">
            <EditorCanvasIconHelper type={type as EditorCanvasTypes} />
            {type}
          </span>
        </li>
      ))}
    </ol>
  );
}

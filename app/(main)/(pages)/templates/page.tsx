import EditorCanvasIconHelper from "@/app/(main)/(pages)/workflows/editor/[id]/_components/editor-canvas-card-icon-helper";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { TEMPLATES } from "@/lib/templates";
import type { EditorCanvasTypes } from "@/lib/types";
import Link from "next/link";
import React from "react";
import UseTemplateButton from "./_components/use-template-button";

export default async function TemplatesPage() {
  const userId = await requireUserId();
  const connections = await db.connections.findMany({ where: { userId }, select: { type: true } });
  const connected = new Set(connections.map((c) => c.type));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Templates</h1>
        <p className="text-sm text-muted-foreground">
          Pick one, check its settings, then turn it on. Nothing is sent until you do.
        </p>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {TEMPLATES.map((template) => {
          const chain = ["Google Drive", ...template.blocks.map((b) => b.type)];
          const missing = chain.filter((t) => ["Discord", "Slack", "Notion"].includes(t) && !connected.has(t));
          return (
            <li key={template.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <h2 className="font-medium">{template.name}</h2>
                <p className="text-sm text-muted-foreground">{template.description}</p>
                <ol aria-label="Blocks" className="mt-3 flex flex-wrap items-center gap-y-2">
                  {chain.map((type, i) => (
                    <li key={type} className="flex items-center">
                      {i > 0 && <span aria-hidden className="h-px w-5 bg-input" />}
                      <span className="flex items-center gap-1.5 rounded-lg border border-input bg-accent px-2 py-1 text-xs [&>svg]:size-3.5">
                        <EditorCanvasIconHelper type={type as EditorCanvasTypes} />
                        {type}
                      </span>
                    </li>
                  ))}
                </ol>
                {missing.length > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Needs <Link href="/connections" className="text-foreground underline">{missing.join(" and ")} connected</Link>
                  </p>
                )}
              </div>
              <UseTemplateButton id={template.id} name={template.name} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

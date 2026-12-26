import { Page } from "@/components/global/page";
import RouteChips from "@/components/global/route-chips";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { TEMPLATES } from "@/lib/templates";
import Link from "next/link";
import React from "react";
import UseTemplateButton from "./_components/use-template-button";

export default async function TemplatesPage() {
  const userId = await requireUserId();
  const connections = await db.connections.findMany({ where: { userId }, select: { type: true } });
  const connected = new Set(connections.map((c) => c.type));

  return (
    <Page title="Templates" description="Pick one, check its settings, then turn it on. Nothing is sent until you do.">
      <ul className="divide-y rounded-xl border bg-card">
        {TEMPLATES.map((template) => {
          const chain = ["Google Drive", ...template.blocks.map((b) => b.type)];
          const missing = chain.filter((t) => ["Discord", "Slack", "Notion"].includes(t) && !connected.has(t));
          return (
            <li key={template.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <h2 className="font-medium">{template.name}</h2>
                <p className="text-sm text-muted-foreground">{template.description}</p>
                <div className="mt-3">
                  <RouteChips types={chain} />
                </div>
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
    </Page>
  );
}

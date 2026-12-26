import { Page } from "@/components/global/page";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { TEMPLATES } from "@/lib/templates";
import React from "react";
import Gallery from "./_components/gallery";

export default async function TemplatesPage() {
  const userId = await requireUserId();
  const connections = await db.connections.findMany({ where: { userId }, select: { type: true } });
  const connected = new Set(connections.map((c) => c.type));

  const items = TEMPLATES.map(({ id, name, description, blocks }) => {
    const chain = ["Google Drive", ...blocks.map((b) => b.type)];
    const missing = chain.filter((t) => ["Discord", "Slack", "Notion"].includes(t) && !connected.has(t));
    return { id, name, description, chain, missing };
  });

  return (
    <Page title="Templates" description="Pick one, check its settings, then turn it on. Nothing is sent until you do.">
      <Gallery items={items} />
    </Page>
  );
}

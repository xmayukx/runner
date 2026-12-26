import { Page } from "@/components/global/page";
import { CONNECTIONS } from "@/lib/constants";
import { db } from "@/lib/db";
import { routeTypes } from "@/lib/route";
import { requireUserId } from "@/lib/session";
import React from "react";
import { ConnectionCard } from "./_components/connection-card";
import { getUserData } from "./_actions/get-user";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

async function ConnectionsPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const userId = await requireUserId();
  const [user, discord, slack, notion, workflows] = await Promise.all([
    getUserData(),
    db.discordWebhook.findFirst({ where: { userId }, select: { guildName: true } }),
    db.slack.findFirst({ where: { userId }, select: { teamName: true } }),
    db.notion.findFirst({ where: { userId }, select: { workspaceName: true } }),
    db.workflows.findMany({ where: { userId }, select: { id: true, name: true, nodes: true, edges: true } }),
  ]);
  const accounts: Record<string, string | undefined> = {
    Discord: discord?.guildName,
    Slack: slack?.teamName,
    Notion: notion?.workspaceName,
  };
  const routes = workflows.map((w) => ({ id: w.id, name: w.name, types: routeTypes(w.nodes, w.edges) }));
  // Google Drive is granted at sign-in, so it is always connected
  const connections: Record<string, boolean> = { "Google Drive": true };
  user?.connections.forEach((c) => (connections[c.type] = true));

  return (
    <Page title="Connections" description="Connect the apps your workflows use. Reconnect one if it stops working.">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          That app could not be connected. Try again, and for Notion make sure you share at least one database.
        </p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {CONNECTIONS.map((connection) => (
          <ConnectionCard
            key={connection.title}
            title={connection.title}
            description={connection.description}
            type={connection.title}
            icon={connection.image}
            connected={connections}
            account={accounts[connection.title]}
            usedBy={routes.filter((r) => r.types.includes(connection.title))}
            manage
          />
        ))}
      </ul>
    </Page>
  );
}

export default ConnectionsPage;

import { Page } from "@/components/global/page";
import { CONNECTIONS } from "@/lib/constants";
import React from "react";
import { ConnectionCard } from "./_components/connection-card";
import { getUserData } from "./_actions/get-user";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

async function ConnectionsPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const user = await getUserData();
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
            manage
          />
        ))}
      </ul>
    </Page>
  );
}

export default ConnectionsPage;

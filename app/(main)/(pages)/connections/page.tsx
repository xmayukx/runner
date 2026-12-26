import { SecondayHeader } from "@/components/global/secondary-header";
import { CONNECTIONS } from "@/lib/constants";
import React from "react";
import { ConnectionCard } from "./_components/connection-card";
import { getUserData } from "./_actions/get-user";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

async function Page({ searchParams }: Props) {
  const { error } = await searchParams;
  const user = await getUserData();
  // Google Drive is granted at sign-in, so it is always connected
  const connections: Record<string, boolean> = { "Google Drive": true };
  user?.connections.forEach((c) => (connections[c.type] = true));

  return (
    <div className=" relative flex flex-col gap-4">
      <SecondayHeader>Connections</SecondayHeader>
      <div className="  relative flex flex-col gap-4">
        <section className=" flex flex-col gap-4 p-6 text-muted-foreground">
          Connect all your apps directly from here. You may need to connect
          these apps regurarly to refresh verification.
          {error && (
            <p role="alert" className="text-red-500">
              That app could not be connected. Try again, and for Notion make
              sure you share at least one database.
            </p>
          )}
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
        </section>
      </div>
    </div>
  );
}

export default Page;

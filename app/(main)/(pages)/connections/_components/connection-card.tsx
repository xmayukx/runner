import { Button } from "@/components/ui/button";
import { ConnectionType } from "@/lib/types";
import Image from "next/image";
import React from "react";
import DisconnectButton from "./disconnect-button";

type Props = {
  type: ConnectionType;
  icon: string;
  title: ConnectionType;
  description: string;
  callback?: () => void;
  connected: {} & any;
  /** Offer to disconnect. */
  manage?: boolean;
};

export const ConnectionCard = ({
  type,
  icon,
  title,
  description,
  callback,
  connected,
  manage,
}: Props) => {
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <Image src={icon} alt="" width={28} height={28} className="object-contain" />
        <h2 className="flex-1 font-medium">{title}</h2>
        {connected[type] && (
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className="size-1.5 rounded-full bg-success" />
            Connected
          </span>
        )}
      </div>
      <p className="flex-1 text-sm text-muted-foreground">{description}</p>
      {!connected[type] && title !== "Google Drive" && (
        <Button asChild variant="outline" className="self-start">
          <a href={`/api/auth/connect/${title.toLowerCase()}`}>Connect</a>
        </Button>
      )}
      {manage && connected[type] && title !== "Google Drive" && <DisconnectButton app={title} />}
    </li>
  );
};

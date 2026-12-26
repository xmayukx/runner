import { Button } from "@/components/ui/button";
import { ConnectionType } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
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
  /** The linked server or workspace. */
  account?: string;
  usedBy: { id: string; name: string }[];
};

export const ConnectionCard = ({
  type,
  icon,
  title,
  description,
  callback,
  connected,
  manage,
  account,
  usedBy,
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
      <div className="flex-1 text-sm text-muted-foreground">
        <p>{account ? `Linked to ${account}` : description}</p>
        {usedBy.length > 0 && (
          <p className="pt-1">
            Used by{" "}
            {usedBy.map((w, i) => (
              <React.Fragment key={w.id}>
                {i > 0 && ", "}
                <Link href={`/workflows/editor/${w.id}`} className="text-foreground underline">
                  {w.name}
                </Link>
              </React.Fragment>
            ))}
          </p>
        )}
      </div>
      {!connected[type] && title !== "Google Drive" && (
        <Button asChild variant="outline" className="self-start">
          <a href={`/api/auth/connect/${title.toLowerCase()}`}>Connect</a>
        </Button>
      )}
      {manage && connected[type] && title !== "Google Drive" && <DisconnectButton app={title} />}
    </li>
  );
};

"use client";
import ConfirmDialog from "@/components/global/confirm-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import React, { useState } from "react";
import { onDisconnect } from "../_actions/disconnect";

export default function DisconnectButton({ app }: { app: string }) {
  const [open, setOpen] = useState(false);
  const confirm = async () => {
    setOpen(false);
    const ok = await onDisconnect(app).catch(() => false);
    toast({ title: ok ? `${app} disconnected` : "Could not disconnect. Try again." });
  };
  return (
    <>
      <Button variant="ghost" size="sm" className="self-start px-0 text-muted-foreground" onClick={() => setOpen(true)}>
        Disconnect
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Disconnect ${app}?`}
        description={`Runner deletes its stored access, and workflows skip their ${app} step. To remove the app itself, do that inside ${app}.`}
        action="Disconnect"
        destructive
        onConfirm={confirm}
      />
    </>
  );
}

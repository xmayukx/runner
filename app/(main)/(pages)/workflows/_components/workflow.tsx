"use client";
import RouteChips from "@/components/global/route-chips";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Link from "next/link";
import React, { useState } from "react";
import WorkflowMenu from "./workflow-menu";
import { onFlowPublish } from "../editor/[id]/_actions/workflow-connections";
import { toast } from "@/hooks/use-toast";

type Props = {
  name: string;
  description: string;
  id: string;
  publish: boolean | null;
  types: string[];
};

export default function Workflow({ name, id, description, publish, types }: Props) {
  const [on, setOn] = useState(!!publish);
  const [busy, setBusy] = useState(false);

  const onPublishFlow = async (next: boolean) => {
    setBusy(true);
    setOn(next); // show it at once; put back if the server says no
    try {
      const result = await onFlowPublish(id, next);
      if (!result.ok) setOn(!next);
      toast({
        title: result.ok ? (next ? "Workflow on" : "Workflow off") : "Not turned on",
        description: result.message,
      });
    } catch {
      setOn(!next);
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setBusy(false);
  };

  return (
    <li className="flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <Link href={`/workflows/editor/${id}`} className="block font-medium hover:underline">
          {name}
        </Link>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        <div className="mt-2">
          {types.length ? <RouteChips types={types} /> : <p className="text-xs text-muted-foreground">No blocks yet</p>}
        </div>
      </div>
      <Label htmlFor={id} className="hidden text-muted-foreground sm:block">
        {busy ? "Working" : on ? "On" : "Off"}
      </Label>
      <Switch id={id} aria-label={`${name} on`} checked={on} disabled={busy} onCheckedChange={onPublishFlow} />
      <WorkflowMenu id={id} name={name} description={description} />
    </li>
  );
}

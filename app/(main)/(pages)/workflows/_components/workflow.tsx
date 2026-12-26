"use client";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Image from "next/image";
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
};

export default function Workflow({ name, id, description, publish }: Props) {
  const [on, setOn] = useState(!!publish);
  const [busy, setBusy] = useState(false);

  const onPublishFlow = async (next: boolean) => {
    setBusy(true);
    try {
      const result = await onFlowPublish(id, next);
      if (result.ok) setOn(next);
      toast({
        title: result.ok ? (next ? "Workflow on" : "Workflow off") : "Not turned on",
        description: result.message,
      });
    } catch {
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setBusy(false);
  };

  return (
    <Card className=" flex w-full items-center justify-between">
      <CardHeader className=" flex flex-col gap-4">
        <Link href={`/workflows/editor/${id}`}>
          <div className=" flex  gap-2">
            <Image
              src={"/googleDrive.png"}
              height={30}
              width={30}
              className="object-contain"
              alt="Google Drive"
            />
            <Image
              src={"/notion.png"}
              height={30}
              width={30}
              className="object-contain"
              alt="notion"
            />
            <Image
              src={"/discord.png"}
              height={30}
              width={30}
              className="object-contain"
              alt="discord"
            />
          </div>
          <div className="">
            <CardTitle className=" text-lg">{name}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </Link>
      </CardHeader>
      <div className="flex items-center gap-4 p-4">
        <WorkflowMenu id={id} name={name} description={description} />
        <div className="flex flex-col items-center gap-2">
        <Label htmlFor={id} className=" text-muted-foreground">
          {busy ? "Working" : on ? "On" : "Off"}
        </Label>
        <Switch
          id={id}
          checked={on}
          disabled={busy}
          onCheckedChange={onPublishFlow}
          className="data-[state=checked]:bg-sun"
        />
        </div>
      </div>
    </Card>
  );
}

"use client";
import { onUseTemplate } from "@/app/(main)/(pages)/workflows/_actions/manage";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

export default function UseTemplateButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    const workflowId = await onUseTemplate(id, new Date().getTimezoneOffset()).catch(() => null);
    if (workflowId) return router.push(`/workflows/editor/${workflowId}`);
    toast({ title: "Could not add the template. Try again." });
    setBusy(false);
  };
  return (
    <Button variant="outline" onClick={add} disabled={busy} aria-label={`Use template: ${name}`}>
      {busy ? "Adding" : "Use template"}
    </Button>
  );
}

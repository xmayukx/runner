"use client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import React from "react";

type Props = { workflowId: string; hookKey?: string; onChange: (hookKey?: string) => void };

/** The secret address another app can call to start this workflow. */
export default function HookLink({ workflowId, hookKey, onChange }: Props) {
  const url = hookKey ? `${window.location.origin}/api/hooks/${workflowId}?key=${hookKey}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Could not copy. Select the link and copy it." });
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-2 border-t pt-4 text-sm">
      <p>Start from another app</p>
      {hookKey ? (
        <>
          <input
            readOnly
            aria-label="Secret link"
            value={url}
            onFocus={(e) => e.target.select()}
            className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={copy}>
              Copy link
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>
              Remove link
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Send a POST while the workflow is on, optionally with JSON such as{" "}
            {'{"name": "report.pdf", "url": "https://…"}'}. Anyone with this link can start it, so keep it private.
            Up to 60 calls an hour.
          </p>
        </>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => onChange(crypto.randomUUID().replaceAll("-", ""))}
        >
          Create a secret link
        </Button>
      )}
    </div>
  );
}

"use client";
import { testDiscordMessage } from "@/app/(main)/(pages)/connections/_actions/discord-connection";
import { testNotionPage } from "@/app/(main)/(pages)/connections/_actions/notion-connection";
import { listBotChannels, testSlackMessage } from "@/app/(main)/(pages)/connections/_actions/slack-connection";
import { Button } from "@/components/ui/button";
import MultipleSelector, { type Option } from "@/components/ui/multiple-selector";
import { fillTemplate, SAMPLE_FILE, VARIABLES } from "@/lib/engine/template";
import { toast } from "@/hooks/use-toast";
import React, { useEffect, useRef, useState } from "react";
import { onCreateNodeTemplate } from "../../../_actions/workflow-connections";
import { getBlockSettings } from "../_actions/block-settings";

type App = "Discord" | "Slack" | "Notion";

type Props = { workflowId: string; type: App; onSaved: (message: string) => void };

export default function BlockSettings({ workflowId, type, onSaved }: Props) {
  const [target, setTarget] = useState<string | null>();
  const [message, setMessage] = useState("");
  const [channels, setChannels] = useState<Option[]>([]);
  const [options, setOptions] = useState<Option[]>();
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const current = JSON.stringify([message, channels.map((c) => c.value)]);

  useEffect(() => {
    getBlockSettings(workflowId, type)
      .then(async (settings) => {
        if (!settings) throw new Error("Not found");
        setMessage(settings.message);
        // show saved channels at once; names arrive with Slack's list
        const chosen = settings.channels.map((value) => ({ value, label: value }));
        setChannels(chosen);
        setSaved(JSON.stringify([settings.message, settings.channels]));
        setTarget(settings.target);
        if (type === "Slack" && settings.target) {
          const list = await listBotChannels().catch(() => []);
          setOptions(list);
          setChannels((now) => now.map((c) => list.find((o) => o.value === c.value) ?? c));
        }
      })
      .catch(() => setFailed(true));
  }, [workflowId, type]);

  if (failed) return <p role="alert" className="text-sm text-destructive">Could not load these settings. Close and reopen.</p>;
  if (target === undefined) return <p className="text-sm text-muted-foreground">Loading</p>;
  if (!target)
    return (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">{type} is not connected.</p>
        <Button asChild>
          <a href={`/api/auth/connect/${type.toLowerCase()}`}>Connect {type}</a>
        </Button>
      </div>
    );

  const preview = fillTemplate(message, { ...SAMPLE_FILE, createdAt: new Date() }, "Preview");

  const insert = (token: string) => {
    const el = box.current!;
    const [from, to] = [el.selectionStart, el.selectionEnd];
    setMessage(message.slice(0, from) + token + message.slice(to));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + token.length, from + token.length);
    });
  };

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch {
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setBusy(false);
  };

  const save = () =>
    act(async () => {
      const result = await onCreateNodeTemplate(message, type, workflowId, channels);
      if (!result) throw new Error("Not saved");
      setSaved(current);
      onSaved(message);
      toast({ title: "Message saved" });
    });

  const test = () =>
    act(async () => {
      const text = fillTemplate(message, { ...SAMPLE_FILE, createdAt: new Date() }, type);
      const { message: result } =
        type === "Discord"
          ? await testDiscordMessage(text)
          : type === "Slack"
            ? await testSlackMessage(channels, text)
            : await testNotionPage(text);
      const sent = result.toLowerCase() === "success";
      toast({ title: sent ? "Test sent" : "Test not sent", description: sent ? undefined : "Check the message and account" });
    });

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-muted-foreground">Connected to {target}</p>

      {type === "Slack" && (
        <div className="flex flex-col gap-1.5">
          <p>Channels</p>
          {options && !options.length ? (
            <p className="text-muted-foreground">Add your Slack bot to a channel, then reopen this block.</p>
          ) : (
            <MultipleSelector
              key={options ? "loaded" : "loading"}
              value={channels}
              onChange={setChannels}
              defaultOptions={options ?? []}
              placeholder="Select channels"
            />
          )}
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        {type === "Notion" ? "Page title" : "Message"}
        <textarea
          ref={box}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          placeholder="New file: {file_name} {file_link}"
          className="resize-y rounded-lg border border-input bg-background p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Insert</span>
        {VARIABLES.map((v) => (
          <button
            key={v.token}
            type="button"
            onClick={() => insert(v.token)}
            className="rounded-md border border-input px-2 py-1 text-xs hover:bg-accent"
          >
            {v.label}
          </button>
        ))}
      </div>
      {preview !== message && (
        <p className="whitespace-pre-wrap break-words rounded-lg border border-dashed p-3 text-muted-foreground">{preview}</p>
      )}

      <div className="flex items-center gap-2">
        <Button onClick={save} disabled={busy || current === saved}>
          {current === saved ? "Saved" : "Save message"}
        </Button>
        <Button variant="outline" onClick={test} disabled={busy || !message || (type === "Slack" && !channels.length)}>
          Test this step
        </Button>
      </div>
      {current !== saved && <p className="text-xs text-foreground">Not saved yet. Runs use the saved message.</p>}
    </div>
  );
}

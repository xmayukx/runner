"use client";
import { toast } from "@/hooks/use-toast";
import React, { useEffect, useState } from "react";
import { getAlertSettings, setAlertApp } from "../_actions/alerts";

export default function AlertSetting({ workflowId }: { workflowId: string }) {
  const [settings, setSettings] = useState<Awaited<ReturnType<typeof getAlertSettings>>>(null);

  useEffect(() => {
    getAlertSettings(workflowId).then(setSettings).catch(() => setSettings(null));
  }, [workflowId]);

  if (!settings) return null;

  const change = async (app: string) => {
    const before = settings;
    setSettings({ ...settings, app });
    if (await setAlertApp(workflowId, app).catch(() => false)) return;
    setSettings(before);
    toast({ title: "Could not save the alert setting" });
  };

  return (
    <label className="mt-4 flex flex-col gap-1.5 border-t pt-4 text-sm">
      If a step fails, tell me in
      <select
        value={settings.app}
        onChange={(e) => change(e.target.value)}
        className="h-9 rounded-lg border border-input bg-background px-2"
      >
        <option value="">Nowhere</option>
        <option value="Discord" disabled={!settings.discord}>
          Discord{settings.discord ? "" : " (not connected)"}
        </option>
        <option value="Slack" disabled={!settings.slack}>
          Slack{settings.slack ? "" : " (save a channel first)"}
        </option>
      </select>
      <span className="text-xs text-muted-foreground">
        Alerts are free. If that app is the one that is down, the alert cannot arrive.
      </span>
    </label>
  );
}

"use client";
import Filters from "@/components/global/filters";
import RouteChips from "@/components/global/route-chips";
import Link from "next/link";
import React, { useState } from "react";
import UseTemplateButton from "./use-template-button";

type Item = { id: string; name: string; description: string; chain: string[]; missing: string[] };

const APPS = ["Discord", "Slack", "Notion", "Custom Webhook"];

export default function Gallery({ items }: { items: Item[] }) {
  const [app, setApp] = useState("All");
  const apps = APPS.filter((a) => items.some((t) => t.chain.includes(a)));

  return (
    <>
      <div className="self-start">
        <Filters label="Sends to" options={["All", ...apps]} value={app} onChange={setApp} />
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {items
          .filter((t) => app === "All" || t.chain.includes(app))
          .map((t) => (
            <li key={t.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <div>
                <h2 className="font-medium">{t.name}</h2>
                <p className="text-sm text-muted-foreground">{t.description}</p>
              </div>
              <div className="flex-1">
                <RouteChips types={t.chain} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {t.missing.length > 0 && (
                    <>
                      Needs{" "}
                      <Link href="/connections" className="text-foreground underline">
                        {t.missing.join(" and ")} connected
                      </Link>
                    </>
                  )}
                </p>
                <UseTemplateButton id={t.id} name={t.name} />
              </div>
            </li>
          ))}
      </ul>
    </>
  );
}

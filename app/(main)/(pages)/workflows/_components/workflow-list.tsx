"use client";
import { Empty } from "@/components/global/page";
import Filters from "@/components/global/filters";
import SearchField from "@/components/global/search-field";
import React, { useState } from "react";
import Workflow from "./workflow";

type Item = { id: string; name: string; description: string; publish: boolean | null; types: string[] };

export default function WorkflowList({ items }: { items: Item[] }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("All");
  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (w) =>
      (show === "All" || !!w.publish === (show === "On")) &&
      [w.name, w.description, ...w.types].some((text) => text.toLowerCase().includes(q)),
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <SearchField value={query} onChange={setQuery} label="Search workflows" />
        <Filters label="Show" options={["All", "On", "Off"]} value={show} onChange={setShow} />
      </div>
      {shown.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {shown.map((w) => (
            <Workflow key={`${w.id}-${w.publish}`} {...w} />
          ))}
        </ul>
      ) : (
        <Empty>No workflow matches.</Empty>
      )}
    </>
  );
}

import { Empty } from "@/components/global/page";
import { routeTypes } from "@/lib/route";
import Link from "next/link";
import React from "react";
import { onGetWorkflows } from "../_actions/workflow-connections";
import { MoreCredits } from "./more-credits";
import Workflow from "./workflow";

export default async function Workflows() {
  const workflows = await onGetWorkflows();
  return (
    <>
      <MoreCredits />
      {workflows.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {workflows.map(({ id, name, description, publish, nodes, edges }) => (
            <Workflow key={id} id={id} name={name} description={description} publish={publish} types={routeTypes(nodes, edges)} />
          ))}
        </ul>
      ) : (
        <Empty>
          No workflows yet.{" "}
          <Link href="/templates" className="text-foreground underline">
            Start from a template
          </Link>
        </Empty>
      )}
    </>
  );
}

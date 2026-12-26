import { Empty } from "@/components/global/page";
import { routeTypes } from "@/lib/route";
import Link from "next/link";
import React from "react";
import { onGetWorkflows } from "../_actions/workflow-connections";
import { MoreCredits } from "./more-credits";
import WorkflowList from "./workflow-list";

export default async function Workflows() {
  const workflows = await onGetWorkflows();
  return (
    <>
      <MoreCredits />
      {workflows.length ? (
        <WorkflowList
          items={workflows.map(({ id, name, description, publish, nodes, edges }) => ({
            id,
            name,
            description,
            publish,
            types: routeTypes(nodes, edges),
          }))}
        />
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

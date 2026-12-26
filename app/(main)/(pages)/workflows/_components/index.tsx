import Link from "next/link";
import React from "react";
import Workflow from "./workflow";
import { onGetWorkflows } from "../_actions/workflow-connections";
import { MoreCredits } from "./more-credits";

type Props = {};

export default async function Workflows({}: Props) {
  const workflows = await onGetWorkflows();
  return (
    <div className="relative flex flex-col gap-4">
      <section className=" flex flex-col m-2">
        <div className="flex flex-col gap-4">
          <MoreCredits />
          {workflows?.length ? (
            workflows.map((workflow) => (
              <Workflow key={workflow.id} {...workflow} />
            ))
          ) : (
            <div className=" text-center mt-28 text-muted-foreground">
              No workflows yet.{" "}
              <Link href="/templates" className="text-foreground underline">
                Start from a template
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

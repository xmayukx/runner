import { Page } from "@/components/global/page";
import React from "react";
import Workflows from "./_components";
import WorkflowButton from "./_components/workflow-button";

export default function WorkflowsPage() {
  return (
    <Page title="Workflows" description="Turn one on and it watches your Drive." actions={<WorkflowButton />}>
      <Workflows />
    </Page>
  );
}

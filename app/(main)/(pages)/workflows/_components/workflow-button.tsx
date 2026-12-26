"use client";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import React from "react";
import { useNewWorkflow } from "./use-new-workflow";

// the sidebar has this button on wider screens
export default function WorkflowButton() {
  const { open, disabled } = useNewWorkflow();
  return (
    <Button onClick={open} disabled={disabled} className="gap-2 md:hidden">
      <Plus className="size-4" />
      New workflow
    </Button>
  );
}

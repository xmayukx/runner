"use client";
import WorkflowForm from "@/components/forms/workflow-form";
import CustomModal from "@/components/global/custom-modal";
import { useBilling } from "@/providers/billing-provider";
import { useModal } from "@/providers/modal-provider";
import React from "react";

export function useNewWorkflow() {
  const { setOpen } = useModal();
  const { credits } = useBilling();
  return {
    disabled: credits === "0",
    open: () =>
      setOpen(
        <CustomModal title="New workflow" subheading="Name it now, add its blocks next.">
          <WorkflowForm />
        </CustomModal>,
      ),
  };
}

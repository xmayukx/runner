"use client";
import ConfirmDialog from "@/components/global/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { MoreHorizontal } from "lucide-react";
import React, { useState } from "react";
import { onDeleteWorkflow, onDuplicateWorkflow, onRenameWorkflow } from "../_actions/manage";

export default function WorkflowMenu({ id, name, description }: { id: string; name: string; description: string }) {
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const act = async (work: Promise<boolean>, success: string) => {
    const ok = await work.catch(() => false);
    toast({ title: ok ? success : "Something went wrong. Try again." });
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${name}`}>
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setRenaming(true)}>Rename</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => act(onDuplicateWorkflow(id), "Copy created, switched off")}>
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDeleting(true)} className="text-destructive">
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={renaming} onOpenChange={setRenaming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename workflow</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              setRenaming(false);
              void act(onRenameWorkflow(id, String(form.get("name")), String(form.get("description"))), "Renamed");
            }}
          >
            <label className="flex flex-col gap-1.5 text-sm">
              Name
              <Input name="name" defaultValue={name} required maxLength={80} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              Description
              <Input name="description" defaultValue={description} maxLength={200} />
            </label>
            <DialogFooter>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${name}?`}
        description="The workflow and its run history are deleted for good."
        action="Delete workflow"
        destructive
        onConfirm={() => {
          setDeleting(false);
          void act(onDeleteWorkflow(id), "Workflow deleted");
        }}
      />
    </>
  );
}

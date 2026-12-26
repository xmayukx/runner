"use client";
import type { Folder } from "@/lib/folders";
import React, { useEffect, useState } from "react";
import { listFolders } from "../_actions/folders";

export default function DriveSettings({ folder, onChange }: { folder?: Folder; onChange: (folder?: Folder) => void }) {
  const [folders, setFolders] = useState<Folder[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listFolders().then(setFolders).catch(() => setFailed(true));
  }, []);

  const missing = folder && folders && !folders.some((f) => f.id === folder.id);

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1.5">
        Watch for new files in
        <select
          className="h-9 rounded-lg border border-input bg-background px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          disabled={!folders}
          value={folder?.id ?? ""}
          onChange={(e) => onChange(folders!.find((f) => f.id === e.target.value))}
        >
          <option value="">All of My Drive</option>
          {folder && !folders?.some((f) => f.id === folder.id) && <option value={folder.id}>{folder.name}</option>}
          {folders?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      {!folders && !failed && <p className="text-muted-foreground">Loading your folders</p>}
      {failed && (
        <p role="alert" className="text-destructive">
          Could not load your folders. Sign out, sign in with Google and try again.
        </p>
      )}
      {missing && (
        <p role="alert" className="text-destructive">
          This folder was not found in your Drive, so nothing will run. Choose another.
        </p>
      )}
      <p className="text-muted-foreground">
        {folder ? "Only files placed directly in this folder count, not files in its subfolders." : "Every new file counts."}{" "}
        Listening starts when you turn the workflow on.
      </p>
    </div>
  );
}

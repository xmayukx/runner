"use client";
import { useRouter } from "next/navigation";
import React, { startTransition, useEffect } from "react";

// a tab opened before a deployment asks for files that no longer exist
const isOldVersion = (error: Error) =>
  error.name === "ChunkLoadError" || /loading (css )?chunk|dynamically imported module/i.test(error.message);

export default function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    // reload by itself, but not in a loop
    const last = Number(sessionStorage.getItem("runner-reloaded") ?? 0);
    if (isOldVersion(error) && Date.now() - last > 30_000) {
      sessionStorage.setItem("runner-reloaded", String(Date.now()));
      window.location.reload();
    }
  }, [error]);

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div role="alert" className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">This page did not load</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        It usually works on a second try. If it keeps happening, reload the page.
      </p>
      <button onClick={retry} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
        Try again
      </button>
      {error.digest && <p className="text-xs text-muted-foreground">Error reference: {error.digest}</p>}
    </div>
  );
}

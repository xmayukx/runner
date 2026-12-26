import { createContext } from "react";

export type LastResult = { status: string; durationMs: number | null };

/** What each block's card shows: its last result, and the saved message of each app. */
export const BlockInfo = createContext<{ results: Record<string, LastResult>; messages: Record<string, string> }>({
  results: {},
  messages: {},
});

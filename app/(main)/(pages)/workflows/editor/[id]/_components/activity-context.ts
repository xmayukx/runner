import { createContext } from "react";

/** Step status by block id for the run in progress. */
export const NodeStatus = createContext<Record<string, string>>({});

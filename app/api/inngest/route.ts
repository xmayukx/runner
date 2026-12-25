import { functions } from "@/lib/engine/functions";
import { inngest } from "@/lib/inngest";
import { serve } from "inngest/next";

export const maxDuration = 60;

export const { GET, POST, PUT } = serve({ client: inngest, functions });

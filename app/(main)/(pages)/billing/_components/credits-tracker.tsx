import { Progress } from "@/components/ui/progress";
import React from "react";

export default function CreditTracker({ credits, tier }: { credits: string; tier: string }) {
  const limit = tier === "Free" ? 10 : tier === "Pro" ? 100 : null;
  const left = Number(credits);
  return (
    <section className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{tier ? `${tier} plan` : "Your plan"}</p>
      <p className="text-2xl font-semibold tabular-nums">
        {limit ? `${credits || 0} of ${limit} credits left` : `${credits} credits`}
      </p>
      {limit && Number.isFinite(left) && (
        <Progress aria-label="Credits left" value={(left / limit) * 100} className="mt-3 h-2 [&>div]:bg-muted-foreground" />
      )}
    </section>
  );
}

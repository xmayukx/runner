"use client";
import { Button } from "@/components/ui/button";
import React from "react";

type Props = {
  onPayment(id: string): void;
  products: any[];
  tier: string;
};

const PLANS: Record<string, { rank: number; price: string; credits: string; about: string }> = {
  Free: { rank: 0, price: "Free", credits: "10 credits", about: "Enough to try a workflow or two." },
  Pro: { rank: 1, price: "$19.99 a month", credits: "100 credits", about: "For workflows that run every day." },
};

export const SubscriptionCard = ({ onPayment, products, tier }: Props) => {
  const current = PLANS[tier]?.rank ?? (tier === "Unlimited" ? 2 : 0);
  const sorted = [...(products ?? [])]
    .filter((p) => PLANS[p.name])
    .sort((a, b) => PLANS[a.name].rank - PLANS[b.name].rank);
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {sorted.map((product) => {
        const plan = PLANS[product.name];
        return (
          <li key={product.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <div>
              <h2 className="font-medium">{product.name}</h2>
              <p className="text-sm text-muted-foreground">{plan.about}</p>
            </div>
            <p className="flex justify-between gap-2 text-sm">
              <span>{plan.credits}</span>
              <span className="font-semibold">{plan.price}</span>
            </p>
            {plan.rank > current ? (
              <Button onClick={() => onPayment(product.default_price)}>Upgrade to {product.name}</Button>
            ) : (
              <p className="flex h-10 items-center text-sm text-muted-foreground">
                {plan.rank === current ? "Your current plan" : "Included in your plan"}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
};

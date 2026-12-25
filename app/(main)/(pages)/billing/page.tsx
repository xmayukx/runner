import { applyCheckout } from "@/lib/apply-checkout";
import { auth } from "@clerk/nextjs/server";
import React from "react";
import Stripe from "stripe";
import BillingDashboard from "./_components/billing-dashboard";

type Props = {
  searchParams?: {
    [key: string]: string | undefined;
  };
};

async function Page(props: Props) {
  const { session_id } = props.searchParams ?? {
    session_id: "",
  };

  const { userId } = await auth();
  if (session_id && userId) {
    const stripe = new Stripe(process.env.STRIPE_SECRET!, {
      typescript: true,
      apiVersion: "2024-10-28.acacia",
    });
    await applyCheckout(stripe, session_id, userId);
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="sticky top-0 z-[10] flex items-center justify-between border-b bg-background/50 p-6 text-4xl backdrop-blur-lg">
        <span>Billing</span>
      </h1>
      <BillingDashboard />
    </div>
  );
}

export default Page;

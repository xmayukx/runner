import { Page } from "@/components/global/page";
import { applyCheckout } from "@/lib/apply-checkout";
import { auth } from "@clerk/nextjs/server";
import React from "react";
import Stripe from "stripe";
import BillingDashboard from "./_components/billing-dashboard";

type Props = {
  searchParams: Promise<{
    [key: string]: string | undefined;
  }>;
};

async function BillingPage(props: Props) {
  const { session_id } = await props.searchParams;

  const { userId } = await auth();
  if (session_id && userId) {
    const stripe = new Stripe(process.env.STRIPE_SECRET!, {
      typescript: true,
      apiVersion: "2024-10-28.acacia",
    });
    await applyCheckout(stripe, session_id, userId);
  }
  return (
    <Page title="Billing" description="Each message a workflow sends uses a credit.">
      <BillingDashboard />
    </Page>
  );
}

export default BillingPage;

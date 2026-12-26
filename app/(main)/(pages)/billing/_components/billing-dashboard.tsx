"use client";

import { useBilling } from "@/providers/billing-provider";
import axios from "axios";
import React, { useEffect, useState } from "react";
import { SubscriptionCard } from "./subcription-card";
import CreditTracker from "./credits-tracker";

type Props = {};

const BillingDashboard = (props: Props) => {
  const { credits, tier } = useBilling();
  const [stripeProducts, setStripeProducts] = useState<any>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const onStripeProducts = async () => {
    setLoading(true);
    const { data } = await axios.get("/api/payment");
    if (data) {
      setStripeProducts(data);
      setLoading(false);
    }
  };

  useEffect(() => {
    onStripeProducts();
  }, []);

  const onPayment = async (id: string) => {
    const { data } = await axios.post(
      "/api/payment",
      {
        priceId: id,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
    window.location.assign(data);
  };

  return (
    <>
      <CreditTracker tier={tier} credits={credits} />
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading plans</p>
      ) : (
        <SubscriptionCard onPayment={onPayment} tier={tier} products={stripeProducts} />
      )}
    </>
  );
};

export default BillingDashboard;

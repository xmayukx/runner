"use client";
import dynamic from "next/dynamic";
import React from "react";

// the chart code is only downloaded when there is something to draw
const LazyCharts = dynamic(() => import("./charts"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl border bg-card motion-reduce:animate-none" />,
});

export default LazyCharts;

import React from "react";
import { getThemeConfig, listPricingPlans, listReviews } from "@/lib/queries";
import { PricingClient } from "@/components/PricingClient";

export const dynamic = "force-dynamic";

export default function PricingPage() {
  const plans = listPricingPlans();
  const theme = getThemeConfig();
  const reviews = listReviews();
  const avg = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : 4.9;

  return <PricingClient plans={plans} theme={theme} reviewStats={{ total: reviews.length, avg }} />;
}

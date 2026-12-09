import React from "react";
import { listReviews } from "@/lib/queries";
import { DanhGiaClient } from "@/components/DanhGiaClient";

export const dynamic = "force-dynamic";

export default function DanhGiaPage() {
  const reviews = listReviews();
  return <DanhGiaClient initialReviews={reviews} />;
}

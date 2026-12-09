import React from "react";
import { notFound } from "next/navigation";
import { CHI, CHI_SLUGS } from "@/lib/lunar";
import { XemNgayClient } from "@/components/XemNgayClient";

export default async function XemNgaySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const monthMatch = slug.match(/^thang-(\d+)-(\d{4})$/);
  if (monthMatch) {
    const month = Number(monthMatch[1]);
    const year = Number(monthMatch[2]);
    if (month < 1 || month > 12 || year < 1900 || year > 2100) {
      notFound();
    }
    return <XemNgayClient initialMonth={{ month, year }} />;
  }

  const zodiacMatch = slug.match(/^tuoi-([a-z]+)$/);
  if (zodiacMatch) {
    const idx = CHI_SLUGS.indexOf(zodiacMatch[1]);
    if (idx === -1) notFound();
    const sampleYear = idx <= 5 ? 1996 + idx : 1984 + idx;
    return (
      <XemNgayClient
        initialZodiac={{ slug: CHI_SLUGS[idx], label: CHI[idx], sampleYear }}
      />
    );
  }

  notFound();
}

import React from "react";
import { notFound } from "next/navigation";
import { getTemplateBySlugOrId, listTemplates, listWishes } from "@/lib/queries";
import { InvitationViewer } from "@/components/InvitationViewer";

export const dynamic = "force-dynamic";

export default async function TemplateDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string; ratio?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const tpl = getTemplateBySlugOrId(slug);
  if (!tpl) notFound();

  const similar = listTemplates({ product: tpl.product })
    .filter((t) => t.id !== tpl.id)
    .slice(0, 6);
  const wishes = listWishes(tpl.id);

  return (
    <InvitationViewer
      mode="template"
      item={tpl}
      similarTemplates={similar}
      initialWishes={wishes}
      guestName={sp.guest || ""}
      initialRatio={sp.ratio}
    />
  );
}

import React from "react";
import { notFound } from "next/navigation";
import { getProjectById, listTemplates, listWishes } from "@/lib/queries";
import { InvitationViewer } from "@/components/InvitationViewer";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ guest?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const project = getProjectById(id);
  if (!project) notFound();

  const similar = listTemplates({ product: "thiep", limit: 6 });
  const wishes = listWishes(project.id);

  return (
    <InvitationViewer
      mode="project"
      item={project}
      similarTemplates={similar}
      initialWishes={wishes}
      guestName={sp.guest || ""}
    />
  );
}

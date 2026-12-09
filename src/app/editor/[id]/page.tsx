import React from "react";
import { notFound } from "next/navigation";
import {
  getProjectById,
  getTemplateBySlugOrId,
  listRsvps,
  listTemplates,
  listWishes,
} from "@/lib/queries";
import { InvitationEditorClient } from "@/components/InvitationEditorClient";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = id === "new" ? null : getProjectById(id);
  if (id !== "new" && !project) notFound();
  const templates = listTemplates();
  const initialTemplateId = project?.template_id || templates[0]?.id || "";
  const initialTemplate = initialTemplateId ? getTemplateBySlugOrId(initialTemplateId) : null;
  const rsvps = project ? listRsvps(project.id) : [];
  const wishes = project ? listWishes(project.id, true) : [];

  return (
    <InvitationEditorClient
      initialProject={project}
      initialTemplate={initialTemplate}
      templates={templates}
      initialRsvps={rsvps}
      initialWishes={wishes}
    />
  );
}

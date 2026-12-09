import React from "react";
import { redirect } from "next/navigation";
import {
  getAdminStats,
  getAnnouncement,
  getHomeFaqs,
  getThemeConfig,
  listBlogs,
  listOrders,
  listPartnerLeads,
  listProjects,
  listPromoCodes,
  listReviews,
  listRsvps,
  listTemplates,
  listWishes,
} from "@/lib/queries";
import { getServerSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      adminUser={{
        name: session.name,
        email: session.email,
        avatar: session.avatar,
        provider: session.provider,
      }}
      stats={getAdminStats()}
      templates={listTemplates({ includeAll: true })}
      projects={listProjects({ includeAll: true })}
      rsvps={listRsvps()}
      wishes={listWishes(undefined, true)}
      reviews={listReviews({ includeAll: true })}
      orders={listOrders()}
      promos={listPromoCodes()}
      partners={listPartnerLeads()}
      blogs={listBlogs({ includeAll: true })}
      theme={getThemeConfig()}
      announcement={getAnnouncement()}
      faqs={getHomeFaqs()}
    />
  );
}

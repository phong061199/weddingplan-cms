import React from "react";
import {
  getHomeFaqs,
  getThemeConfig,
  listBlogs,
  listProjects,
  listReviews,
  listTemplates,
} from "@/lib/queries";
import { HomeClientSections } from "@/components/HomeClientSections";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const theme = getThemeConfig();
  const templates = listTemplates({ product: "thiep" });
  const community = listProjects({ communityOnly: true });
  const reviews = listReviews();
  const blogs = listBlogs();
  const faqs = getHomeFaqs();

  const avg =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
      : 4.9;

  return (
    <HomeClientSections
      theme={theme}
      templates={templates}
      community={community}
      reviews={reviews}
      blogs={blogs}
      faqs={faqs}
      reviewStats={{ total: reviews.length, avg }}
    />
  );
}

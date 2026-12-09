import React from "react";
import { BlogsIndexView } from "@/components/BlogsIndexView";

export const dynamic = "force-dynamic";

export default async function BlogCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  return <BlogsIndexView activeCategory={category} />;
}

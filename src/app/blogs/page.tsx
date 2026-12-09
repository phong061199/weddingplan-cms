import React from "react";
import { BlogsIndexView } from "@/components/BlogsIndexView";

export const dynamic = "force-dynamic";

export default function BlogsPage() {
  return <BlogsIndexView activeCategory="all" />;
}

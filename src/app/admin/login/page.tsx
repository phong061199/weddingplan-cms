import React from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getServerSession();
  if (session?.role === "admin") {
    redirect("/admin");
  }

  return <AdminLoginClient />;
}

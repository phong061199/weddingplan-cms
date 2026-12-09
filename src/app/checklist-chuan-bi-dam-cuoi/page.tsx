import type { Metadata } from "next";
import React from "react";
import checklistData from "@/data/checklist.json";
import { ChecklistClient, type ChecklistGroup } from "@/components/ChecklistClient";

export const metadata: Metadata = {
  title: "Checklist Chuẩn Bị Đám Cưới Từ A–Z (6 Tháng Trước Cưới) | Wedding",
  description:
    "Theo dõi và đánh dấu toàn bộ 41 công việc chuẩn bị đám cưới từ 6 tháng đến 1 ngày trước lễ cưới: sức khoẻ, nghi lễ, chụp ảnh, trang phục, thiệp cưới và khách mời.",
};

export default function ChecklistPage() {
  return <ChecklistClient initialGroups={checklistData as ChecklistGroup[]} />;
}

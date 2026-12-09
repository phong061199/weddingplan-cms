import type { Metadata } from "next";
import React from "react";
import budgetData from "@/data/budget.json";
import { BudgetClient, type BudgetGroup } from "@/components/BudgetClient";

export const metadata: Metadata = {
  title: "Bảng Dự Trù Chi Phí Đám Cưới Chi Tiết | Wedding",
  description:
    "Quản lý ngân sách cưới và chi phí thực tế cho 73 hạng mục theo từng giai đoạn: thống nhất hai gia đình, sửa nhà, chụp ảnh cưới, dạm ngõ, ăn hỏi và lễ thành hôn.",
};

export default function BudgetPage() {
  return <BudgetClient initialGroups={budgetData as BudgetGroup[]} />;
}

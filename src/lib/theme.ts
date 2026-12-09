export interface PastelThemeConfig {
  siteName: string;
  tagline: string;
  primaryPink: string;
  primaryPinkHover: string;
  primaryMint: string;
  primaryMintHover: string;
  softPinkBg: string;
  softMintBg: string;
  inkColor: string;
  heroTitleTop: string;
  heroTitleBottom: string;
  heroSubtitle: string;
  trialDays: number;
  storageDays: number;
  proPrice: number;
  conciergePrice: number;
  contactPhone: string;
  contactEmail: string;
  companyName: string;
  taxCode: string;
  address: string;
}

export const DEFAULT_THEME_CONFIG: PastelThemeConfig = {
  siteName: "Wedding",
  tagline: "Thiệp cưới online Wedding",
  primaryPink: "#5C1429",
  primaryPinkHover: "#7A1C34",
  primaryMint: "#5C1429",
  primaryMintHover: "#7A1C34",
  softPinkBg: "#F6F6F6",
  softMintBg: "#F6F6F6",
  inkColor: "#1F1A1C",
  heroTitleTop: "Chuyện tình...",
  heroTitleBottom: "ngày cưới",
  heroSubtitle:
    "Chạm nhẹ vào công nghệ – lưu giữ trọn vẹn yêu thương. Tạo thiệp cưới online phong cách sang trọng, tinh tế.",
  trialDays: 5,
  storageDays: 30,
  proPrice: 250000,
  conciergePrice: 50000,
  contactPhone: "",
  contactEmail: "info@weddingplan.dpdns.org",
  companyName: "Công ty TNHH Wedding Plan",
  taxCode: "",
  address: "",
};

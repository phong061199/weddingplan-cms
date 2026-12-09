import type { Metadata } from "next";
import "./globals.css";
import { getAnnouncement, getThemeConfig } from "@/lib/queries";
import { getServerSession } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thiệp Cưới Online Miễn Phí – Tạo Trong 2 Phút | Wedding",
  description:
    "Tạo thiệp cưới online miễn phí trong 2 phút: phong cách sang trọng tinh tế, mẫu đẹp, nhạc nền, xác nhận tham dự RSVP, QR mừng cưới và trang quản trị Admin CMS.",
  icons: {
    icon: "/mi.png",
    apple: "/mi.png",
  },
  other: {
    "zalo-platform-site-verification": "IFQn3xs47oaz-wqHweyd1nE3bJZ_zKvlC3am",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = getThemeConfig();
  const announcement = getAnnouncement();
  const session = await getServerSession();

  const cssVars = {
    "--brand-primary": theme.primaryPink,
    "--brand-primary-hover": theme.primaryPinkHover,
    "--pastel-pink-deep": theme.primaryPink,
    "--pastel-pink-hover": theme.primaryPinkHover,
    "--pastel-mint-deep": theme.primaryMint,
    "--pastel-mint-hover": theme.primaryMintHover,
    "--pastel-pink-soft": theme.softPinkBg,
    "--pastel-mint-soft": theme.softMintBg,
    "--pastel-ink": theme.inkColor,
  } as React.CSSProperties;

  return (
    <html lang="vi" style={cssVars}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col font-main">
        <SiteHeader announcement={announcement} initialUser={session} />
        <main className="flex-1">{children}</main>
        <SiteFooter theme={theme} />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-vietnam",
});

export const metadata: Metadata = {
  title: "Luma AI — English Learning Platform",
  description:
    "Nền tảng học tiếng Anh thông minh bằng AI dành cho người Việt — biến audio, video và URL thành bài học cá nhân hóa.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${plusJakarta.variable} ${beVietnam.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

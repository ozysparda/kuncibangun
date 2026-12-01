import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KunciBangun — Kendali RAB & Escrow Upah Tukang",
    template: "%s · KunciBangun",
  },
  description:
    "Kunci RAB sebelum tukang mulai, kunci upah di escrow, dan cairkan termin hanya setelah checklist mutu terpenuhi.",
};

export const viewport: Viewport = {
  themeColor: "#1E3A8A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}

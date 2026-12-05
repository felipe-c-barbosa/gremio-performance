import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/site";
import {
  CURRENT_SEASON_YEAR,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  formatHistoricalYearsList,
} from "@/lib/seasons.config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: `Grêmio no Brasileirão | Comparativo ${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`,
  description: `Dashboard comparando a campanha do Grêmio no Brasileirão ${CURRENT_SEASON_YEAR} com ${formatHistoricalYearsList()}.`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

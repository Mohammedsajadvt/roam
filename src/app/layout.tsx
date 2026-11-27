import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { RoamStoreProvider } from "@/lib/roam-store";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "roam · India Vehicle Rentals & Fleet OS",
  description:
    "Self-drive cars, motorcycles, vans, commercial trucks & luxury coaches across India. Powered by Next.js and Firebase.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#f6f8f6] text-[#192e27]">
        <RoamStoreProvider>{children}</RoamStoreProvider>
      </body>
    </html>
  );
}

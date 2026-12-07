import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppProviders } from "@/src/components/AppShell";
import "./globals.css";

const bodyFont = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "TELADOC | Mental Health Services Platform",
  description:
    "A digital mental health platform for secure accounts, professional discovery, appointment booking, clinical records, messaging, verification, and admin operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={bodyFont.variable}>
      <body>
        {/* One auth session for the whole app, kept across navigations. */}
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

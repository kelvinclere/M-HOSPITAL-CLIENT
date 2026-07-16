import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "M-Hospital | Mental Health Services Platform",
  description:
    "A digital mental health platform for secure accounts, professional discovery, appointment booking, clinical records, messaging, verification, and admin operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

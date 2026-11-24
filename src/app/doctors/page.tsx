import type { Metadata } from "next";
import { DoctorsDirectoryPage } from "@/src/features/home/DoctorsDirectoryPage";

export const metadata: Metadata = {
  title: "Find a doctor | M-Hospital",
  description: "Browse verified mental-health professionals by specialty, location, and session type.",
};

export default function DoctorsPage() {
  return <DoctorsDirectoryPage />;
}

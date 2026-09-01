import type { Metadata } from "next";

import { ProfilePage } from "@/src/features/profile/ProfilePage";

export const metadata: Metadata = {
  title: "My profile | TELADOC",
  description: "Review your TELADOC account, professional details, and availability.",
};

export default function ProfileRoute() {
  return <ProfilePage />;
}

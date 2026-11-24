import type { Metadata } from "next";

import { ProfilePage } from "@/src/features/profile/ProfilePage";

export const metadata: Metadata = {
  title: "My profile | M-Hospital",
  description: "Review your M-Hospital account, professional details, and availability.",
};

export default function ProfileRoute() {
  return <ProfilePage />;
}

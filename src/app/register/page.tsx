import type { Metadata } from "next";
import { AuthRoutePage } from "@/src/features/auth/AuthRoutePage";

export const metadata: Metadata = {
  title: "Create an account | TELADOC",
  description: "Create your TELADOC client or professional account.",
};

export default function RegisterRoute() {
  return <AuthRoutePage initialMode="register" />;
}

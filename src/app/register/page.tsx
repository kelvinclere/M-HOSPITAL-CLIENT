import type { Metadata } from "next";
import { AuthRoutePage } from "@/src/features/auth/AuthRoutePage";

export const metadata: Metadata = {
  title: "Create an account | M-Hospital",
  description: "Create your M-Hospital client or professional account.",
};

export default function RegisterRoute() {
  return <AuthRoutePage initialMode="register" />;
}

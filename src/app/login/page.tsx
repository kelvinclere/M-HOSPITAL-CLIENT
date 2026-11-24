import type { Metadata } from "next";
import { AuthRoutePage } from "@/src/features/auth/AuthRoutePage";

export const metadata: Metadata = {
  title: "Sign in | Teladoc",
  description: "Sign in securely to your Teladoc care workspace.",
};

export default function LoginRoute() {
  return <AuthRoutePage initialMode="login" />;
}

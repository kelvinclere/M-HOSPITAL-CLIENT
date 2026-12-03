import type { Metadata } from "next";
import { VirtualCarePage } from "@/src/features/virtual-care/VirtualCarePage";

export const metadata: Metadata = {
  title: "Virtual care check-in | M-Hospital",
  description: "Take a private, guided mental-health check-in and review helpful next steps.",
};

export default function Page() {
  return <VirtualCarePage />;
}

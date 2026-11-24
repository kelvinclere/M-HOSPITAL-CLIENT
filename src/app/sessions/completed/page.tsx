import type { Metadata } from "next";
import { CompletedSessionsPage } from "@/src/features/sessions/CompletedSessionsPage";

export const metadata: Metadata = {
  title: "Completed sessions | M-Hospital",
  description: "Review completed care sessions and client feedback history.",
};

export default function CompletedSessionsRoute() {
  return <CompletedSessionsPage />;
}

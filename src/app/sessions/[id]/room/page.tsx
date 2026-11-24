import type { Metadata } from "next";
import { SessionRoomPage } from "@/src/features/sessions/SessionRoomPage";

export const metadata: Metadata = {
  title: "Session room | Teladoc",
  description: "Join your private care session.",
};

export default function SessionRoomRoute() {
  return <SessionRoomPage />;
}

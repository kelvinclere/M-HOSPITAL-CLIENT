import type { BackendAppointment } from "@/src/types/auth";

/** Clients must book at least this far ahead (mirrors Appointment::MINIMUM_BOOKING_NOTICE). */
export const MIN_BOOKING_NOTICE_MS = 12 * 60 * 60 * 1000;

export function toLocalInputValue(date: Date) {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return offsetDate.toISOString().slice(0, 16);
}

export function sessionRoomHref(appointmentId: string) {
  return `/sessions/${appointmentId}/room`;
}

export type SessionJoinState = "open" | "early" | "closed" | "unavailable";

/** Whether the in-app session room can be entered right now. */
export function sessionJoinState(appointment: BackendAppointment, now: number): SessionJoinState {
  if (appointment.session_mode !== "virtual") return "unavailable";
  if (appointment.status === "in_progress") return "open";
  if (appointment.status !== "confirmed") return "unavailable";

  const opensAt = new Date(appointment.meeting?.joinable_from ?? new Date(appointment.starts_at).getTime() - 10 * 60_000).getTime();
  const closesAt = new Date(appointment.meeting?.joinable_until ?? new Date(appointment.ends_at).getTime() + 30 * 60_000).getTime();
  if (now < opensAt) return "early";
  if (now > closesAt) return "closed";
  return "open";
}

export function formatMeetingDuration(seconds?: number | null) {
  if (!seconds || seconds <= 0) return null;
  if (seconds < 60) return "under a minute";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
}

"use client";

import { useEffect, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { Panel, RowList, StatusPill, type Tone } from "@/src/components/ui-kit";
import { dashboardApi } from "@/src/lib/api";
import { sessionJoinState } from "@/src/lib/sessionTiming";
import { tokens } from "@/src/theme/appTheme";
import type { AuthUser, BackendAppointment, BackendAppointmentStatus, BackendDashboardSummary, ProfessionalProfile } from "@/src/types/auth";
import type { Appointment, AppointmentStatus, Professional, SessionMode, WorkspaceItem } from "@/src/types/platform";

export function useDashboardSummary(accessToken: string) {
  const [summary, setSummary] = useState<BackendDashboardSummary | null>(null);

  useEffect(() => {
    let active = true;

    dashboardApi.show(accessToken)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) setSummary(null);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  return summary;
}

/** Ticks every 30s so join buttons react as session rooms open and close. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function getTimeBasedGreetingText(user: AuthUser) {
  let hour = new Date().getHours();

  try {
    const formattedHour = new Intl.DateTimeFormat("en", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: user.time_zone,
    }).format(new Date());
    hour = Number(formattedHour);
  } catch {
    hour = new Date().getHours();
  }

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function todayLabel() {
  return new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

export function formatDisplayDate(value?: string | null) {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export function formatDisplayDateTime(value?: string | null) {
  if (!value) return "Time to be agreed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function appointmentStatusLabel(status: BackendAppointmentStatus): AppointmentStatus {
  const labels: Record<BackendAppointmentStatus, AppointmentStatus> = {
    pending_payment: "Requested",
    confirmed: "Accepted",
    in_progress: "In progress",
    completed: "Completed",
    cancelled_by_client: "Cancelled",
    cancelled_by_professional: "Cancelled",
    declined: "Declined",
    no_show: "No show",
  };

  return labels[status];
}

export function statusTone(status: AppointmentStatus): Tone {
  if (status === "Accepted" || status === "Confirmed" || status === "Completed") return "success";
  if (status === "Requested" || status === "In progress") return "warning";
  if (status === "Declined" || status === "No show") return "danger";
  return "neutral";
}

export function backendAppointmentToAppointment(appointment: BackendAppointment): Appointment {
  return {
    id: appointment.id,
    patient: appointment.client.name,
    professional: appointment.professional.name,
    mode: appointment.session_mode === "physical" ? "Physical" : "Virtual",
    time: formatDisplayDateTime(appointment.starts_at),
    status: appointmentStatusLabel(appointment.status),
    reason: appointment.client_reason || "Service request",
    declineReason: appointment.cancellation_reason,
    meetingUrl: appointment.meeting_url,
    feeCents: appointment.fee_cents,
    currency: appointment.currency,
    paymentStatus: appointment.payment_status,
  };
}

export function formatRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatFee(cents?: number, currency = "KES") {
  if (typeof cents !== "number") return "Not provided";
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function isApprovedProfessional(user: AuthUser) {
  if (user.role !== "professional") return true;

  const verificationStatus = user.professional_profile?.verification_status ?? user.status;
  return ["approved", "verified", "active"].includes(verificationStatus);
}

export function initialsForName(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function sessionModeForProfile(profile: ProfessionalProfile): SessionMode {
  if (profile.virtual_fee_cents > 0 && profile.physical_fee_cents > 0) return "Hybrid";
  if (profile.physical_fee_cents > 0) return "Physical";
  return "Virtual";
}

export function professionalProfileToCard(profile: ProfessionalProfile): Professional {
  const specialty = profile.specialties?.[0]?.name ?? formatRole(profile.professional_type);

  return {
    id: profile.id,
    name: profile.name,
    title: profile.headline || formatRole(profile.professional_type),
    specialty,
    languages: profile.languages?.length ? profile.languages : ["Not provided"],
    location: profile.location || "Online",
    fee: formatFee(profile.virtual_fee_cents || profile.physical_fee_cents, profile.currency),
    rating: profile.rating_count > 0 ? profile.rating_average.toFixed(1) : "New",
    sessionMode: sessionModeForProfile(profile),
    nextSlots: [profile.accepting_clients ? "Available" : "Not available"],
    initials: initialsForName(profile.name) || "DR",
    acceptingClients: profile.accepting_clients,
  };
}

export function appointmentDateParts(value?: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;

  return {
    month: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
    day: new Intl.DateTimeFormat("en", { day: "numeric" }).format(date),
    weekday: new Intl.DateTimeFormat("en", { weekday: "long" }).format(date),
    time: new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(date),
    full: new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(date),
  };
}

export function appointmentSpecialty(appointment: BackendAppointment) {
  return appointment.professional.specialties?.[0]?.name ?? formatRole(appointment.professional.professional_type);
}

export function patientStatus(appointment: BackendAppointment, now: number): { label: string; tone: Tone } {
  if (appointment.status === "confirmed" && sessionJoinState(appointment, now) === "closed") {
    return { label: "Not attended", tone: "danger" };
  }
  const paid = appointment.payment_status === "paid" || appointment.fee_cents === 0;

  switch (appointment.status) {
    case "pending_payment":
      return paid ? { label: "Awaiting doctor", tone: "info" } : { label: "Payment due", tone: "warning" };
    case "confirmed":
      return { label: "Confirmed", tone: "success" };
    case "in_progress":
      return { label: "In progress", tone: "brand" };
    case "completed":
      return { label: "Completed", tone: "neutral" };
    case "declined":
      return { label: "Declined", tone: "danger" };
    case "no_show":
      return { label: "Missed", tone: "danger" };
    default:
      return { label: "Cancelled", tone: "neutral" };
  }
}

export function needsPayment(appointment: BackendAppointment) {
  return appointment.status === "pending_payment" && appointment.payment_status !== "paid" && appointment.fee_cents > 0;
}

/** Compact calendar tile used in appointment rows. */
export function DateTile({ value, size = "md" }: { value?: string | null; size?: "md" | "lg" }) {
  const parts = appointmentDateParts(value);
  const large = size === "lg";
  return (
    <Box
      sx={{
        width: large ? 64 : 48,
        flexShrink: 0,
        textAlign: "center",
        py: large ? 1 : 0.5,
        borderRadius: 2,
        bgcolor: tokens.surfaceMuted,
        border: `1px solid ${tokens.border}`,
      }}
    >
      <Typography sx={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: tokens.brand, lineHeight: 1.4 }}>
        {parts?.month ?? "TBA"}
      </Typography>
      <Typography sx={{ fontSize: large ? 24 : 18, fontWeight: 600, lineHeight: 1.15, color: "text.primary" }}>
        {parts?.day ?? "–"}
      </Typography>
      {large ? (
        <Typography variant="caption" color="text.secondary">
          {parts?.weekday.slice(0, 3) ?? ""}
        </Typography>
      ) : null}
    </Box>
  );
}

/** A simple titled list of workspace items (notifications, tasks, members). */
export function WorkspaceList({ title, description, items }: { title: string; description: string; items: WorkspaceItem[] }) {
  return (
    <Panel title={title} description={description} sx={{ height: "100%" }}>
      <RowList>
        {items.map((item) => (
          <Stack key={item.title} direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {item.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.description}
              </Typography>
            </Box>
            <StatusPill label={item.meta} />
          </Stack>
        ))}
      </RowList>
    </Panel>
  );
}

/** A labelled metric with a slim progress bar. */
export function ProgressMetric({ label, value, helper, progress }: { label: string; value: string; helper: string; progress: number }) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", gap: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
          {value}
        </Typography>
      </Stack>
      <Box sx={{ mt: 1, height: 6, borderRadius: 99, bgcolor: "#EEF1F4", overflow: "hidden" }}>
        <Box sx={{ width: `${clamped}%`, height: "100%", borderRadius: 99, bgcolor: tokens.brand, transition: "width 300ms ease" }} />
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
        {helper}
      </Typography>
    </Box>
  );
}

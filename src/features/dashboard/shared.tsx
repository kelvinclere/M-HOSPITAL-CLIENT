"use client";

import { useEffect, useState } from "react";
import { Panel, RowList, StatusPill, type Tone } from "@/src/components/ui-kit";
import { dashboardApi } from "@/src/lib/api";
import { sessionJoinState } from "@/src/lib/sessionTiming";
import { Progress } from "@/src/components/ui/progress";
import { cn } from "@/src/lib/utils";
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
    <div className={cn("shrink-0 rounded-lg border bg-muted text-center", large ? "w-16 py-2" : "w-12 py-1")}>
      <div className="text-[11px] font-semibold uppercase leading-snug tracking-wider text-primary">{parts?.month ?? "TBA"}</div>
      <div className={cn("font-semibold leading-tight", large ? "text-2xl" : "text-lg")}>{parts?.day ?? "–"}</div>
      {large ? <div className="text-xs text-muted-foreground">{parts?.weekday.slice(0, 3) ?? ""}</div> : null}
    </div>
  );
}

/** A simple titled list of workspace items (notifications, tasks, members). */
export function WorkspaceList({ title, description, items }: { title: string; description: string; items: WorkspaceItem[] }) {
  return (
    <Panel title={title} description={description}>
      <RowList>
        {items.map((item) => (
          <div key={item.title} className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{item.title}</p>
              <p className="text-muted-foreground">{item.description}</p>
            </div>
            <StatusPill label={item.meta} />
          </div>
        ))}
      </RowList>
    </Panel>
  );
}

/** A labelled metric with a slim progress bar. */
export function ProgressMetric({ label, value, helper, progress }: { label: string; value: string; helper: string; progress: number }) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <Progress value={clamped} className="mt-2 h-1.5 bg-slate-100" />
      <p className="mt-1.5 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

import type { ReactNode } from "react";

export type RoleKey = "client" | "professional" | "organization" | "admin";

export type SessionMode = "Virtual" | "Physical" | "Hybrid";

export type AppointmentStatus =
  | "Requested"
  | "Accepted"
  | "Confirmed"
  | "In progress"
  | "Completed"
  | "Cancelled"
  | "Declined"
  | "No show";

export type RoleProfile = {
  key: RoleKey;
  label: string;
  title: string;
  helper: string;
  actions: string[];
  fields: string[];
  permissions: string[];
};

export type FeatureItem = {
  title: string;
  description: string;
  endpoint: string;
};

export type Professional = {
  id: string;
  name: string;
  title: string;
  specialty: string;
  languages: string[];
  location: string;
  fee: string;
  rating: string;
  sessionMode: SessionMode;
  nextSlots: string[];
  initials: string;
  acceptingClients: boolean;
};

export type Appointment = {
  id: string;
  patient: string;
  professional: string;
  mode: SessionMode;
  time: string;
  status: AppointmentStatus;
  reason: string;
  declineReason?: string | null;
  meetingUrl?: string | null;
  feeCents?: number;
  currency?: string;
  paymentStatus?: "initiated" | "pending" | "paid" | "failed" | "cancelled" | "refunded" | null;
};

export type WorkspaceItem = {
  title: string;
  description: string;
  meta: string;
};

export type DashboardMetric = {
  label: string;
  value: string;
  helper: string;
};

export type IconMap = Record<string, ReactNode>;

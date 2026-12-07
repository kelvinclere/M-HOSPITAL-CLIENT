import type { RoleKey } from "@/src/types/platform";

export type BackendRole = "client" | "professional" | "admin" | "super_admin" | "organization_admin";

export type AuthUser = {
  id: string;
  email: string;
  role: BackendRole;
  status: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone_number?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  locale: string;
  time_zone: string;
  email_verified: boolean;
  created_at: string;
  client_profile?: ClientProfile | null;
  professional_profile?: ProfessionalProfile | null;
};

export type ClientProfile = {
  bio?: string | null;
  location?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
};

export type ProfessionalProfile = {
  id: string;
  user_id: string;
  name: string;
  professional_type: string;
  verification_status: string;
  headline?: string | null;
  bio?: string | null;
  location?: string | null;
  languages?: string[];
  years_experience: number;
  virtual_fee_cents: number;
  physical_fee_cents: number;
  currency: string;
  session_duration_minutes: number;
  accepting_clients: boolean;
  rating_average: number;
  rating_count: number;
  license_number?: string;
  specialties?: Array<{ id: string; name: string; slug: string }>;
};

export type PendingProfessionalApplication = {
  user: AuthUser;
  professional_profile: ProfessionalProfile;
};

export type AdminProfessionalInsight = {
  professional_profile: ProfessionalProfile;
  clients_served_count: number;
  completed_sessions_count: number;
};

export type VerificationRequest = {
  id: string;
  status: "draft" | "submitted" | "approved" | "rejected";
  documents: Array<Record<string, unknown>>;
  review_notes?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  created_at: string;
};

export type BackendAppointmentStatus =
  | "pending_payment"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled_by_client"
  | "cancelled_by_professional"
  | "declined"
  | "no_show";

export type BackendSessionMode = "virtual" | "physical";

export type BackendAppointment = {
  id: string;
  status: BackendAppointmentStatus;
  session_mode: BackendSessionMode;
  starts_at: string;
  ends_at: string;
  fee_cents: number;
  currency: string;
  location?: string | null;
  meeting_url?: string | null;
  client_reason?: string | null;
  cancellation_reason?: string | null;
  completed_at?: string | null;
  payment_status?: BackendPaymentStatus | null;
  client: { id: string; name: string };
  professional: ProfessionalProfile;
  review?: AppointmentReview | null;
  meeting?: AppointmentMeeting | null;
  created_at: string;
};

/** Attendance recorded by the in-app session room. Durations are in seconds. */
export type AppointmentMeeting = {
  joinable_from: string;
  joinable_until: string;
  started_at?: string | null;
  ended_at?: string | null;
  duration_seconds: number;
  client_joined_at?: string | null;
  professional_joined_at?: string | null;
  client_seconds: number;
  professional_seconds: number;
};

export type BackendPaymentStatus = "initiated" | "pending" | "paid" | "failed" | "cancelled" | "refunded";

export type BackendPayment = {
  id: string;
  appointment_id: string;
  status: BackendPaymentStatus;
  provider: "mpesa" | "card" | "manual" | "paystack";
  amount_cents: number;
  platform_fee_cents: number;
  currency: string;
  provider_reference?: string | null;
  checkout_reference?: string | null;
  authorization_url?: string | null;
  failure_reason?: string | null;
  paid_at?: string | null;
  refunded_at?: string | null;
  created_at: string;
};

export type AppointmentReview = {
  id: string;
  appointment_id: string;
  rating: number;
  comment?: string | null;
  created_at: string;
};

export type CreateReviewPayload = {
  appointment_id: string;
  review: {
    rating: number;
    comment?: string;
  };
};

export type DashboardOrganizationSummary = {
  id: string;
  name: string;
  status: string;
  members: number;
  managers: number;
};

export type AdminActivityEvent = {
  kind: "user_joined" | "verification_requested" | "payment_received" | "session_completed";
  title: string;
  detail: string;
  at: string;
};

export type BackendDashboardSummary = {
  role: BackendRole;
  generated_at: string;
  unread_notifications: number;
  upcoming_appointments?: BackendAppointment[];
  unread_messages?: number;
  total_sessions?: number;
  completed_sessions?: number;
  care_team_size?: number;
  total_clients?: number;
  pending_requests?: number;
  scheduled_sessions?: number;
  completion_rate?: number;
  gross_earnings_cents?: number;
  platform_fees_cents?: number;
  net_earnings_cents?: number;
  currency?: string;
  rating_average?: number;
  rating_count?: number;
  users?: number;
  active_users?: number;
  new_users_last_30_days?: number;
  users_by_role?: Record<string, number>;
  appointments?: number;
  appointments_last_30_days?: number;
  completed_appointments?: number;
  professionals_pending_verification?: number;
  payment_volume_cents?: number;
  platform_revenue_cents?: number;
  appointments_by_status?: Partial<Record<BackendAppointmentStatus, number>>;
  professionals_by_status?: Record<string, number>;
  monthly_appointments?: { month: string; count: number }[];
  recent_activity?: AdminActivityEvent[];
  organizations?: DashboardOrganizationSummary[];
  total_members?: number;
  total_managers?: number;
};

export type CreateAppointmentPayload = {
  professional_profile_id: string;
  starts_at: string;
  session_mode?: BackendSessionMode;
  client_reason?: string;
};

export type AuthTokens = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: "Bearer";
};

export type AuthSession = {
  user: AuthUser;
  tokens: AuthTokens;
};

export type TwoFactorChallenge = {
  challenge_id: string;
  expires_at?: string | null;
  resend_available_at?: string | null;
  masked_email?: string | null;
  development_otp?: string | null;
};

export type LoginResponse = AuthSession | TwoFactorChallenge;

export type LoginPayload = {
  email: string;
  password: string;
};

export type VerifyOtpPayload = {
  challenge_id: string;
  otp: string;
};

export type ResendOtpPayload = {
  challenge_id: string;
};

export type RegisterPayload = {
  user: {
    email: string;
    password: string;
    password_confirmation: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    date_of_birth?: string;
    gender?: string;
    locale?: string;
    time_zone?: string;
    role: "client" | "professional";
  };
  professional_profile?: {
    professional_type: "therapist" | "counselor" | "psychologist" | "psychiatrist";
    license_number: string;
    headline?: string;
    bio?: string;
    location?: string;
    languages?: string[];
    years_experience?: number;
    virtual_fee_cents?: number;
    physical_fee_cents?: number;
    currency?: string;
    session_duration_minutes?: number;
  };
};

export type ProfessionalProfileRegistration = NonNullable<RegisterPayload["professional_profile"]>;

export type UpdateProfilePayload = {
  user?: Partial<Pick<AuthUser, "first_name" | "last_name" | "phone_number" | "date_of_birth" | "gender" | "locale" | "time_zone">>;
  profile?: Partial<ClientProfile> &
    Partial<
      Pick<
        ProfessionalProfile,
        | "headline"
        | "bio"
        | "location"
        | "license_number"
        | "years_experience"
        | "virtual_fee_cents"
        | "physical_fee_cents"
        | "currency"
        | "session_duration_minutes"
        | "accepting_clients"
      >
    > & { languages?: string[] };
};

export function roleToDashboardRole(role: BackendRole): RoleKey {
  if (role === "super_admin") return "admin";
  if (role === "organization_admin") return "organization";
  return role;
}

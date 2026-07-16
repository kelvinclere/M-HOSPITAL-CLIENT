import type {
  Appointment,
  DashboardMetric,
  FeatureItem,
  RoleProfile,
  WorkspaceItem,
} from "@/src/types/platform";

export const roleProfiles: RoleProfile[] = [
  {
    key: "client",
    label: "Client",
    title: "Client account",
    helper: "Register, manage your profile, discover verified professionals, book sessions, message safely, and read shared care summaries.",
    actions: ["Register", "Sign in", "Reset password", "Deactivate account"],
    fields: ["First name", "Last name", "Email", "Phone", "Location", "Emergency contact"],
    permissions: ["Professional discovery", "Appointment booking", "Secure messages", "Shared summaries", "Reviews"],
  },
  {
    key: "professional",
    label: "Professional",
    title: "Professional account",
    helper: "Apply with license details, submit verification documents, publish availability, manage appointments, and maintain clinical records.",
    actions: ["Apply", "Submit verification", "Set weekly hours", "Add time off"],
    fields: ["Professional type", "License number", "Languages", "Fees", "Session duration"],
    permissions: ["Availability", "Appointment lifecycle", "Private notes", "Treatment plans", "Client messaging"],
  },
  {
    key: "organization",
    label: "Organization",
    title: "Organization workspace",
    helper: "Create an organization, invite members, track session credits, and coordinate wellness access for teams.",
    actions: ["Create organization", "Invite member", "Remove member", "Review credits"],
    fields: ["Organization name", "Contact email", "Contact phone", "Member role"],
    permissions: ["Memberships", "Credits", "Team access", "Status review"],
  },
  {
    key: "admin",
    label: "Admin",
    title: "Admin control room",
    helper: "Moderate accounts, approve professional verification, publish content pages, maintain emergency resources, and audit platform activity.",
    actions: ["Search users", "Suspend account", "Approve verification", "Publish content"],
    fields: ["Role", "Status", "Search query", "Review notes"],
    permissions: ["User controls", "Verification queue", "Content pages", "Emergency resources", "Audit visibility"],
  },
];

export const platformMetrics: DashboardMetric[] = [
  {
    label: "Verified professionals",
    value: "148",
    helper: "Discovery only lists active, accepting, verified profiles.",
  },
  {
    label: "Appointment states",
    value: "7",
    helper: "Requested, confirmed, started, completed, cancelled, declined, and no-show flows.",
  },
  {
    label: "Clinical privacy",
    value: "Encrypted",
    helper: "Private notes and diagnoses stay professional-only; clients see shared summaries.",
  },
  {
    label: "Public support",
    value: "24/7",
    helper: "Emergency resources and policy content remain available without login.",
  },
];

export const discoveryFeatures: FeatureItem[] = [
  {
    title: "Specialty search",
    description: "Browse active specialties and filter professionals by anxiety, trauma, family care, addiction, psychiatry, or other slugs.",
    endpoint: "GET /api/v1/specialties",
  },
  {
    title: "Professional filters",
    description: "Filter by professional type, specialty, location, language, maximum fee, and available session mode.",
    endpoint: "GET /api/v1/professionals",
  },
  {
    title: "Computed slots",
    description: "Weekly availability, time off, existing bookings, duration, and session mode combine into available appointment slots.",
    endpoint: "GET /api/v1/professionals/:id/availability",
  },
];

export const careFeatures: FeatureItem[] = [
  {
    title: "Appointment booking",
    description: "Clients request a virtual or physical appointment with a reason, idempotency key, and selected professional slot.",
    endpoint: "POST /api/v1/appointments",
  },
  {
    title: "Session records",
    description: "Professionals write private notes, diagnosis, treatment plan, and a shareable client summary.",
    endpoint: "PUT /api/v1/appointments/:id/session_record/upsert",
  },
  {
    title: "Secure conversations",
    description: "Participants open one conversation per client/professional pair and exchange encrypted follow-up messages.",
    endpoint: "POST /api/v1/conversations/:id/messages",
  },
];

export const appointments: Appointment[] = [
  {
    id: "sample-appointment-1",
    patient: "Grace N.",
    professional: "Dr. Amina Wekesa",
    mode: "Virtual",
    time: "Today 4:30 PM",
    status: "Confirmed",
    reason: "Anxiety follow-up after workplace stress.",
  },
  {
    id: "sample-appointment-2",
    patient: "Brian K.",
    professional: "Peter Otieno",
    mode: "Physical",
    time: "Tomorrow 9:00 AM",
    status: "Requested",
    reason: "Family counselling intake.",
  },
  {
    id: "sample-appointment-3",
    patient: "Corporate Wellness",
    professional: "Dr. Lydia Mwangi",
    mode: "Virtual",
    time: "Friday 11:00 AM",
    status: "Completed",
    reason: "Medication review and shared plan.",
  },
];

export const professionalWorkspace: WorkspaceItem[] = [
  {
    title: "Weekly availability",
    description: "Mon, Wed, Fri windows active for virtual and physical sessions.",
    meta: "3 active windows",
  },
  {
    title: "Time off",
    description: "Blocks unavailable days before slots are offered to clients.",
    meta: "1 upcoming block",
  },
  {
    title: "Clinical record",
    description: "Private notes saved; treatment plan ready to share with the client.",
    meta: "Draft updated",
  },
];

export const adminWorkspace: WorkspaceItem[] = [
  {
    title: "Verification queue",
    description: "Review professional license, licensing body, documents, and notes.",
    meta: "12 pending",
  },
  {
    title: "User moderation",
    description: "Search by role, status, or email, then update account status.",
    meta: "4 suspended",
  },
  {
    title: "Emergency resources",
    description: "Maintain active crisis contacts and ordering per country.",
    meta: "KE active",
  },
];

export const notifications: WorkspaceItem[] = [
  {
    title: "Appointment confirmed",
    description: "Dr. Amina accepted the virtual session.",
    meta: "Unread",
  },
  {
    title: "Summary shared",
    description: "A care plan summary is available from the completed appointment.",
    meta: "Read",
  },
  {
    title: "Verification update",
    description: "Admin requested clearer documentation for licensing review.",
    meta: "Unread",
  },
];

export const specialties = ["Anxiety", "Trauma", "Depression", "Family", "Addiction", "Psychiatry"];

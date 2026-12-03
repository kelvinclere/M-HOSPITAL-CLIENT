import type {
  AuthSession,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  AuthTokens,
  AuthUser,
  TwoFactorChallenge,
  ProfessionalProfile,
  PendingProfessionalApplication,
  AdminProfessionalInsight,
  VerificationRequest,
  UpdateProfilePayload,
  BackendAppointment,
  BackendDashboardSummary,
  BackendPayment,
  AppointmentReview,
  CreateReviewPayload,
  CreateAppointmentPayload,
  ResendOtpPayload,
  VerifyOtpPayload,
} from "@/src/types/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

type ApiEnvelope<T> = {
  data: T;
  meta?: unknown;
};

type ApiErrorEnvelope = {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[] | string>;
  };
};

export class ApiError extends Error {
  code: string;
  status: number;
  details?: Record<string, string[] | string>;

  constructor(message: string, status: number, code = "request_failed", details?: Record<string, string[] | string>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function parseJson<T>(response: Response): Promise<T | null> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  return JSON.parse(text) as T;
}

async function request<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
  });

  const payload = await parseJson<ApiEnvelope<T> & ApiErrorEnvelope>(response);

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message ?? "Request failed. Please try again.",
      response.status,
      error?.code,
      error?.details,
    );
  }

  return (payload?.data ?? null) as T;
}

export const authApi = {
  register(payload: RegisterPayload) {
    return request<AuthSession>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginPayload) {
    return request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  verifyOtp(payload: VerifyOtpPayload) {
    return request<AuthSession>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  resendOtp(payload: ResendOtpPayload) {
    return request<TwoFactorChallenge>("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  refresh(refreshToken: string) {
    return request<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  },

  logout(refreshToken: string) {
    return request<null>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  },

  me(accessToken: string) {
    return request<AuthUser>("/me", {}, accessToken);
  },

  updateMe(accessToken: string, payload: UpdateProfilePayload) {
    return request<AuthUser>(
      "/me",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      accessToken,
    );
  },
};

// The public directory changes rarely; share one request across pages for a short time.
const PROFESSIONALS_TTL_MS = 30_000;
let professionalsCache: { at: number; promise: Promise<ProfessionalProfile[]> } | null = null;

export const professionalApi = {
  list() {
    if (professionalsCache && Date.now() - professionalsCache.at < PROFESSIONALS_TTL_MS) {
      return professionalsCache.promise;
    }
    const promise = request<ProfessionalProfile[]>("/professionals?per_page=100");
    professionalsCache = { at: Date.now(), promise };
    // Never cache a failure.
    promise.catch(() => {
      if (professionalsCache?.promise === promise) professionalsCache = null;
    });
    return promise;
  },
};

export const dashboardApi = {
  show(accessToken: string) {
    return request<BackendDashboardSummary>("/dashboard", {}, accessToken);
  },
};

export const verificationApi = {
  submit(accessToken: string, documents: Array<Record<string, unknown>>) {
    return request<VerificationRequest>(
      "/verification_request/submit",
      {
        method: "POST",
        body: JSON.stringify({ documents }),
      },
      accessToken,
    );
  },
};

export const adminApi = {
  listPendingProfessionals(accessToken: string) {
    return request<PendingProfessionalApplication[]>("/admin/professionals/pending", {}, accessToken);
  },

  listProfessionalInsights(accessToken: string) {
    return request<AdminProfessionalInsight[]>("/admin/professionals/insights", {}, accessToken);
  },

  approveProfessional(accessToken: string, professionalProfileId: string) {
    return request<PendingProfessionalApplication>(
      `/admin/professionals/${professionalProfileId}/approve`,
      {
        method: "PATCH",
      },
      accessToken,
    );
  },

  rejectProfessional(accessToken: string, professionalProfileId: string) {
    return request<PendingProfessionalApplication>(
      `/admin/professionals/${professionalProfileId}/reject`,
      {
        method: "PATCH",
      },
      accessToken,
    );
  },
};

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const appointmentApi = {
  list(accessToken: string) {
    return request<BackendAppointment[]>("/appointments", {}, accessToken);
  },

  listCompleted(accessToken: string) {
    return request<BackendAppointment[]>("/appointments?status=completed&per_page=100", {}, accessToken);
  },

  create(accessToken: string, payload: CreateAppointmentPayload) {
    return request<BackendAppointment>(
      "/appointments",
      {
        method: "POST",
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
        body: JSON.stringify({ appointment: payload }),
      },
      accessToken,
    );
  },

  /** Accepts at the time the client chose, unless `startsAt` reschedules it. */
  accept(accessToken: string, appointmentId: string, startsAt?: string) {
    return request<BackendAppointment>(
      `/appointments/${appointmentId}/accept`,
      {
        method: "PATCH",
        body: JSON.stringify(startsAt ? { starts_at: startsAt } : {}),
      },
      accessToken,
    );
  },

  decline(accessToken: string, appointmentId: string, reason: string) {
    return request<BackendAppointment>(
      `/appointments/${appointmentId}/decline`,
      {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      },
      accessToken,
    );
  },

  show(accessToken: string, appointmentId: string) {
    return request<BackendAppointment>(`/appointments/${appointmentId}`, {}, accessToken);
  },

  /** Enter the in-app session room; starts attendance tracking. */
  join(accessToken: string, appointmentId: string) {
    return request<BackendAppointment>(`/appointments/${appointmentId}/join`, { method: "POST" }, accessToken);
  },

  /** Tells the server this participant is still in the room. */
  heartbeat(accessToken: string, appointmentId: string) {
    return request<BackendAppointment>(`/appointments/${appointmentId}/heartbeat`, { method: "POST" }, accessToken);
  },

  /** `keepalive` lets the request finish even while the tab is closing. */
  leave(accessToken: string, appointmentId: string) {
    return request<BackendAppointment>(`/appointments/${appointmentId}/leave`, { method: "POST", keepalive: true }, accessToken);
  },

  clear(accessToken: string, appointmentId: string) {
    return request<BackendAppointment>(
      `/appointments/${appointmentId}/clear`,
      {
        method: "PATCH",
      },
      accessToken,
    );
  },
};

export const paymentApi = {
  initializePaystack(accessToken: string, appointmentId: string) {
    return request<BackendPayment>(
      "/payments",
      {
        method: "POST",
        headers: { "Idempotency-Key": createIdempotencyKey() },
        body: JSON.stringify({ appointment_id: appointmentId, provider: "paystack" }),
      },
      accessToken,
    );
  },

  verifyPaystack(accessToken: string, reference: string) {
    return request<BackendPayment>(
      "/payments/verify",
      {
        method: "POST",
        body: JSON.stringify({ reference }),
      },
      accessToken,
    );
  },
};

export const reviewApi = {
  create(accessToken: string, payload: CreateReviewPayload) {
    return request<AppointmentReview>(
      "/reviews",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      accessToken,
    );
  },
};

export function formatApiError(error: unknown) {
  if (error instanceof ApiError) {
    const detailText = error.details
      ? Object.entries(error.details)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`)
          .join(" ")
      : "";

    return detailText ? `${error.message} ${detailText}` : error.message;
  }

  if (error instanceof TypeError) {
    return `Unable to reach the backend API at ${API_BASE_URL}. Make sure the Rails server is running and NEXT_PUBLIC_API_BASE_URL is correct.`;
  }

  return "Something went wrong. Please try again.";
}

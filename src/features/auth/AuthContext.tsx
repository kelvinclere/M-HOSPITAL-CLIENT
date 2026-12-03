"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, authApi, formatApiError } from "@/src/lib/api";
import { clearStoredSession, readStoredSession, writeStoredSession } from "@/src/lib/authStorage";
import type { AuthSession, LoginPayload, LoginResponse, RegisterPayload, ResendOtpPayload, TwoFactorChallenge, UpdateProfilePayload, VerifyOtpPayload } from "@/src/types/auth";
import { roleToDashboardRole } from "@/src/types/auth";
import type { RoleKey } from "@/src/types/platform";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  session: AuthSession | null;
  status: AuthStatus;
  error: string | null;
  dashboardRole: RoleKey | null;
  login: (payload: LoginPayload) => Promise<LoginResponse>;
  verifyOtp: (payload: VerifyOtpPayload) => Promise<AuthSession>;
  resendOtp: (payload: ResendOtpPayload) => Promise<TwoFactorChallenge>;
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>;
  logout: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isAuthSession(response: LoginResponse): response is AuthSession {
  return "tokens" in response;
}

/** True when the JWT's `exp` is at least `marginMs` away. Never trusted for authorization, only for UI timing. */
function accessTokenValidFor(token: string, marginMs: number) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp * 1000 - Date.now() > marginMs;
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  const setSession = (nextSession: AuthSession | null) => {
    setSessionState(nextSession);
    if (nextSession) {
      writeStoredSession(nextSession);
      setStatus("authenticated");
    } else {
      clearStoredSession();
      setStatus("unauthenticated");
    }
  };

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const stored = readStoredSession();
      if (!stored) {
        if (active) setStatus("unauthenticated");
        return;
      }

      // A still-valid access token means we can show the app right away from
      // the stored session and confirm the user in the background.
      if (stored.user?.id && accessTokenValidFor(stored.tokens.access_token, 60_000) && active) {
        setSessionState(stored);
        setStatus("authenticated");
      }

      try {
        const user = await authApi.me(stored.tokens.access_token);
        if (active) setSession({ ...stored, user });
      } catch {
        try {
          const tokens = await authApi.refresh(stored.tokens.refresh_token);
          const user = await authApi.me(tokens.access_token);
          if (active) setSession({ user, tokens });
        } catch {
          if (active) setSession(null);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function login(payload: LoginPayload) {
    setError(null);
    try {
      const response = await authApi.login(payload);
      if (!isAuthSession(response)) return response;

      const nextSession = response;
      const user = await authApi.me(nextSession.tokens.access_token);
      const hydratedSession = { ...nextSession, user };
      setSession(hydratedSession);
      return hydratedSession;
    } catch (nextError) {
      setError(formatApiError(nextError));
      throw nextError;
    }
  }

  async function verifyOtp(payload: VerifyOtpPayload) {
    setError(null);
    try {
      const nextSession = await authApi.verifyOtp(payload);
      const user = await authApi.me(nextSession.tokens.access_token);
      const hydratedSession = { ...nextSession, user };
      setSession(hydratedSession);
      return hydratedSession;
    } catch (nextError) {
      const message = nextError instanceof ApiError && nextError.status === 429
        ? "Too many verification attempts. Please try again later."
        : "Invalid or expired OTP.";
      setError(message);
      throw nextError;
    }
  }

  async function resendOtp(payload: ResendOtpPayload) {
    setError(null);
    try {
      return await authApi.resendOtp(payload);
    } catch (nextError) {
      const message = nextError instanceof ApiError && nextError.status === 429
        ? "Please wait before requesting another OTP."
        : formatApiError(nextError);
      setError(message);
      throw nextError;
    }
  }

  async function register(payload: RegisterPayload) {
    setError(null);
    try {
      const nextSession = await authApi.register(payload);
      const user = await authApi.me(nextSession.tokens.access_token);
      const hydratedSession = { ...nextSession, user };
      setSession(hydratedSession);
      return hydratedSession;
    } catch (nextError) {
      setError(formatApiError(nextError));
      throw nextError;
    }
  }

  async function updateProfile(payload: UpdateProfilePayload) {
    if (!session) throw new Error("You must be signed in to update your profile.");

    setError(null);
    try {
      const user = await authApi.updateMe(session.tokens.access_token, payload);
      const nextSession = { ...session, user };
      setSession(nextSession);
      return nextSession;
    } catch (nextError) {
      setError(formatApiError(nextError));
      throw nextError;
    }
  }

  async function logout() {
    const refreshToken = session?.tokens.refresh_token;
    setError(null);
    setSession(null);
    if (!refreshToken) return;

    try {
      await authApi.logout(refreshToken);
    } catch {
      // Local logout should still succeed even if the token was already revoked.
    }
  }

  const value: AuthContextValue = {
    session,
    status,
    error,
    dashboardRole: session ? roleToDashboardRole(session.user.role) : null,
    login,
    verifyOtp,
    resendOtp,
    register,
    updateProfile,
    logout,
    clearError: () => setError(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import { ArrowBack, CallEnd, CheckCircle, Schedule, Shield, Videocam } from "@mui/icons-material";
import { Alert, Avatar, Box, Button, CircularProgress, CssBaseline, Paper, Stack, ThemeProvider, Typography } from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { ApiError, appointmentApi, authApi, formatApiError } from "@/src/lib/api";
import { readStoredSession, writeStoredSession } from "@/src/lib/authStorage";
import { formatMeetingDuration, sessionJoinState } from "@/src/lib/sessionTiming";
import { appTheme } from "@/src/theme/appTheme";
import type { AuthTokens, BackendAppointment } from "@/src/types/auth";

const HEARTBEAT_MS = 30_000;
const headingFont = "var(--font-heading), var(--font-body), Inter, sans-serif";

// Minimal surface of the Jitsi Meet IFrame API that this page uses.
type JitsiApi = {
  addListener: (event: string, listener: () => void) => void;
  dispose: () => void;
};
type JitsiApiConstructor = new (
  domain: string,
  options: {
    roomName: string;
    parentNode: HTMLElement;
    width: string;
    height: string;
    userInfo?: { displayName?: string; email?: string };
    configOverwrite?: Record<string, unknown>;
    interfaceConfigOverwrite?: Record<string, unknown>;
  },
) => JitsiApi;

declare global {
  interface Window {
    JitsiMeetExternalAPI?: JitsiApiConstructor;
  }
}

function loadJitsiScript(domain: string) {
  return new Promise<JitsiApiConstructor>((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) {
      resolve(window.JitsiMeetExternalAPI);
      return;
    }
    const script = document.createElement("script");
    script.src = `https://${domain}/external_api.js`;
    script.async = true;
    script.onload = () => (window.JitsiMeetExternalAPI ? resolve(window.JitsiMeetExternalAPI) : reject(new Error("Video service did not load.")));
    script.onerror = () => reject(new Error("Could not reach the video service. Check your connection and try again."));
    document.body.appendChild(script);
  });
}

function parseMeetingUrl(meetingUrl: string) {
  const url = new URL(meetingUrl);
  return { domain: url.host, roomName: decodeURIComponent(url.pathname.replace(/^\/+/, "")) };
}

function formatClock(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (value: number) => value.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function formatDateTime(value?: string | null) {
  if (!value) return "Time to be agreed";
  return new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short" }).format(new Date(value));
}

type RoomPhase = "lobby" | "connecting" | "live" | "ended";

function SessionRoom() {
  const params = useParams<{ id: string }>();
  const appointmentId = params.id;
  const { session, status } = useAuth();
  const [appointment, setAppointment] = useState<BackendAppointment | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [phase, setPhase] = useState<RoomPhase>("lobby");
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const tokensRef = useRef<AuthTokens | null>(null);
  const jitsiRef = useRef<JitsiApi | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<RoomPhase>("lobby");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (session) tokensRef.current = session.tokens;
  }, [session]);

  // Sessions outlast the 15-minute access token, so refresh it when the API rejects it.
  const withToken = useCallback(async <T,>(call: (accessToken: string) => Promise<T>): Promise<T> => {
    const tokens = tokensRef.current;
    if (!tokens) throw new Error("You are signed out. Please sign in again.");
    try {
      return await call(tokens.access_token);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      const nextTokens = await authApi.refresh(tokens.refresh_token);
      tokensRef.current = nextTokens;
      const stored = readStoredSession();
      if (stored) writeStoredSession({ ...stored, tokens: nextTokens });
      return call(nextTokens.access_token);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    withToken((token) => appointmentApi.show(token, appointmentId))
      .then((record) => {
        if (active) setAppointment(record);
      })
      .catch((error) => {
        if (active) setLoadError(formatApiError(error));
      });
    return () => {
      active = false;
    };
  }, [appointmentId, status, withToken]);

  const disposeVideo = useCallback(() => {
    jitsiRef.current?.dispose();
    jitsiRef.current = null;
  }, []);

  const leaveSession = useCallback(async () => {
    if (phaseRef.current !== "live" && phaseRef.current !== "connecting") return;
    phaseRef.current = "ended";
    setPhase("ended");
    disposeVideo();
    try {
      const record = await withToken((token) => appointmentApi.leave(token, appointmentId));
      setAppointment(record);
    } catch (error) {
      setRoomError(formatApiError(error));
    }
  }, [appointmentId, disposeVideo, withToken]);

  // Presence: heartbeat while inside, and tell the server when the tab closes.
  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setInterval(() => {
      withToken((token) => appointmentApi.heartbeat(token, appointmentId)).catch(() => undefined);
    }, HEARTBEAT_MS);
    const onPageHide = () => {
      const token = tokensRef.current?.access_token;
      if (token) void appointmentApi.leave(token, appointmentId).catch(() => undefined);
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [appointmentId, phase, withToken]);

  // Leaving the page through in-app navigation also ends this participant's attendance.
  useEffect(() => () => {
    if (phaseRef.current === "live" || phaseRef.current === "connecting") {
      const token = tokensRef.current?.access_token;
      if (token) void appointmentApi.leave(token, appointmentId).catch(() => undefined);
    }
    jitsiRef.current?.dispose();
  }, [appointmentId]);

  async function joinSession() {
    if (!appointment || !session) return;
    setRoomError(null);
    setPhase("connecting");
    phaseRef.current = "connecting";

    let joined = false;
    try {
      const record = await withToken((token) => appointmentApi.join(token, appointment.id));
      joined = true;
      setAppointment(record);
      if (!record.meeting_url) throw new Error("This session does not have a video room yet.");

      const { domain, roomName } = parseMeetingUrl(record.meeting_url);
      const JitsiMeetExternalAPI = await loadJitsiScript(domain);
      if (!containerRef.current) return;

      const api = new JitsiMeetExternalAPI(domain, {
        roomName,
        parentNode: containerRef.current,
        width: "100%",
        height: "100%",
        userInfo: { displayName: session.user.full_name },
        configOverwrite: { prejoinConfig: { enabled: false }, prejoinPageEnabled: false, disableDeepLinking: true },
        interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false, MOBILE_APP_PROMO: false },
      });
      jitsiRef.current = api;
      api.addListener("readyToClose", () => void leaveSession());
      api.addListener("videoConferenceLeft", () => void leaveSession());

      setJoinedAt(Date.now());
      setPhase("live");
      phaseRef.current = "live";
    } catch (error) {
      disposeVideo();
      setPhase("lobby");
      phaseRef.current = "lobby";
      // The video failed after attendance started; don't leave a phantom participant in the room.
      if (joined) void withToken((token) => appointmentApi.leave(token, appointment.id)).catch(() => undefined);
      setRoomError(error instanceof ApiError ? formatApiError(error) : error instanceof Error ? error.message : formatApiError(error));
    }
  }

  const isClient = session?.user.role === "client";
  const otherParty = appointment ? (isClient ? appointment.professional.name : appointment.client.name) : "";
  const backHref = "/";
  const joinState = appointment ? sessionJoinState(appointment, now) : "unavailable";
  const elapsedSeconds = joinedAt ? Math.max(0, Math.floor((now - joinedAt) / 1000)) : 0;
  const opensInSeconds = appointment?.meeting ? Math.max(0, Math.floor((new Date(appointment.meeting.joinable_from).getTime() - now) / 1000)) : 0;
  const recordedDuration = formatMeetingDuration(appointment?.meeting?.duration_seconds);
  const yourSeconds = appointment?.meeting ? (isClient ? appointment.meeting.client_seconds : appointment.meeting.professional_seconds) : 0;
  const theirSeconds = appointment?.meeting ? (isClient ? appointment.meeting.professional_seconds : appointment.meeting.client_seconds) : 0;

  if (status === "loading" || (status === "authenticated" && !appointment && !loadError)) {
    return (
      <Stack sx={{ minHeight: "100dvh", alignItems: "center", justifyContent: "center", gap: 2 }}>
        <CircularProgress />
        <Typography color="text.secondary">Preparing your session room...</Typography>
      </Stack>
    );
  }

  if (status === "unauthenticated") {
    return (
      <Stack sx={{ minHeight: "100dvh", alignItems: "center", justifyContent: "center", gap: 2, px: 2, textAlign: "center" }}>
        <Typography variant="h5">Please sign in to join your session</Typography>
        <Button variant="contained" component={NextLink} href="/login">Sign in</Button>
      </Stack>
    );
  }

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: phase === "live" ? "#0B1D1C" : "#F3F6F7" }}>
      {/* Top bar */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 2, sm: 3 },
          py: 1.5,
          bgcolor: phase === "live" ? "#0B1D1C" : "white",
          borderBottom: phase === "live" ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(20,33,61,0.08)",
          color: phase === "live" ? "white" : "text.primary",
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
          <Box sx={{ display: "flex", bgcolor: "white", borderRadius: 1.5, px: 0.75, py: 0.4 }}>
            <BrandLogo width={110} />
          </Box>
          {phase === "live" ? (
            <Box sx={{ minWidth: 0, display: { xs: "none", sm: "block" } }}>
              <Typography sx={{ fontWeight: 750 }} noWrap>Session with {otherParty}</Typography>
            </Box>
          ) : null}
        </Stack>
        {phase === "live" ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", px: 1.5, py: 0.6, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)" }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#F04438", boxShadow: "0 0 0 4px rgba(240,68,56,0.25)" }} />
              <Typography variant="body2" sx={{ fontWeight: 750, fontVariantNumeric: "tabular-nums" }}>{formatClock(elapsedSeconds)}</Typography>
            </Stack>
            <Button variant="contained" color="error" startIcon={<CallEnd />} onClick={() => void leaveSession()} sx={{ borderRadius: 999 }}>
              Leave
            </Button>
          </Stack>
        ) : (
          <Button component={NextLink} href={backHref} startIcon={<ArrowBack />} sx={{ borderRadius: 999 }}>
            Dashboard
          </Button>
        )}
      </Stack>

      {/* Video stays mounted so Jitsi can attach to it while connecting. */}
      <Box
        ref={containerRef}
        sx={{
          flex: 1,
          position: "relative",
          display: phase === "live" || phase === "connecting" ? "block" : "none",
          "& iframe": { position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 },
        }}
      />

      {phase === "connecting" ? (
        <Stack sx={{ position: "fixed", inset: 0, top: 64, alignItems: "center", justifyContent: "center", gap: 2, color: "white", pointerEvents: "none" }}>
          <CircularProgress sx={{ color: "white" }} />
          <Typography>Connecting to your session...</Typography>
        </Stack>
      ) : null}

      {phase === "lobby" || phase === "ended" ? (
        <Stack sx={{ flex: 1, alignItems: "center", justifyContent: "center", px: 2, py: 4 }}>
          <Paper sx={{ width: "100%", maxWidth: 520, p: { xs: 3, sm: 4 }, borderRadius: 3, border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 24px 60px rgba(11,70,66,0.09)" }}>
            {loadError ? (
              <Stack spacing={2}>
                <Alert severity="error">{loadError}</Alert>
                <Button variant="contained" component={NextLink} href={backHref} sx={{ borderRadius: 999 }}>Back to dashboard</Button>
              </Stack>
            ) : appointment ? (
              <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
                <Avatar sx={{ width: 64, height: 64, bgcolor: phase === "ended" ? "rgba(17,94,89,0.1)" : "primary.main", color: phase === "ended" ? "primary.main" : "white" }}>
                  {phase === "ended" ? <CheckCircle sx={{ fontSize: 34 }} /> : <Videocam sx={{ fontSize: 32 }} />}
                </Avatar>
                <Box>
                  <Typography component="h1" sx={{ fontFamily: headingFont, fontWeight: 800, fontSize: { xs: "1.6rem", sm: "1.9rem" }, lineHeight: 1.2 }}>
                    {phase === "ended" ? "You have left the session" : `Session with ${otherParty}`}
                  </Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.75 }}>{formatDateTime(appointment.starts_at)}</Typography>
                </Box>

                {phase === "ended" ? (
                  <Stack spacing={1} sx={{ width: "100%", p: 2, borderRadius: 2, bgcolor: "#F3F6F7", textAlign: "left" }}>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>Session record</Typography>
                    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                      <Typography variant="body2" color="text.secondary">Time together</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 750 }}>{recordedDuration ?? "Not connected together"}</Typography>
                    </Stack>
                    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                      <Typography variant="body2" color="text.secondary">You were in the room</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 750 }}>{formatMeetingDuration(yourSeconds) ?? "—"}</Typography>
                    </Stack>
                    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                      <Typography variant="body2" color="text.secondary">{otherParty} was in the room</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 750 }}>{formatMeetingDuration(theirSeconds) ?? "—"}</Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ pt: 0.5 }}>
                      {appointment.status === "completed"
                        ? "This session is complete and now appears in your history."
                        : "The session completes once both of you have left the room."}
                    </Typography>
                  </Stack>
                ) : null}

                {roomError ? <Alert severity="error" sx={{ width: "100%", textAlign: "left" }}>{roomError}</Alert> : null}

                {phase === "lobby" ? (
                  joinState === "open" ? (
                    <Stack spacing={1.5} sx={{ width: "100%" }}>
                      <Button size="large" variant="contained" startIcon={<Videocam />} onClick={() => void joinSession()} sx={{ borderRadius: 999, minHeight: 50 }}>
                        Join session now
                      </Button>
                      <Typography variant="caption" color="text.secondary">
                        Your browser will ask for camera and microphone access. Join and leave times are recorded for both of you.
                      </Typography>
                    </Stack>
                  ) : joinState === "early" ? (
                    <Stack spacing={1} sx={{ width: "100%", p: 2, borderRadius: 2, bgcolor: "rgba(17,94,89,0.06)" }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "center", color: "primary.main" }}>
                        <Schedule />
                        <Typography sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>Room opens in {formatClock(opensInSeconds)}</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">You can join 10 minutes before the start time. Keep this page open.</Typography>
                    </Stack>
                  ) : (
                    <Alert severity="info" sx={{ width: "100%", textAlign: "left" }}>
                      {appointment.status === "completed"
                        ? "This session has already ended."
                        : appointment.status === "pending_payment"
                          ? "This session has not been confirmed yet."
                          : appointment.session_mode === "physical"
                            ? "This is an in-person session."
                            : "This session is no longer available to join."}
                    </Alert>
                  )
                ) : (
                  <Button variant="contained" component={NextLink} href={backHref} sx={{ borderRadius: 999, width: "100%" }}>
                    Back to dashboard
                  </Button>
                )}

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.secondary" }}>
                  <Shield sx={{ fontSize: 16 }} />
                  <Typography variant="caption">Private session room for you and {otherParty}.</Typography>
                </Stack>
              </Stack>
            ) : null}
          </Paper>
        </Stack>
      ) : null}
    </Box>
  );
}

export function SessionRoomPage() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <AuthProvider>
        <SessionRoom />
      </AuthProvider>
    </ThemeProvider>
  );
}

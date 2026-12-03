"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import { ArrowBack, CallEnd, CheckCircleOutline, LockOutlined, ScheduleOutlined, VideocamOutlined } from "@mui/icons-material";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { AppProviders } from "@/src/components/AppShell";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge, LoadingState } from "@/src/components/ui-kit";
import { useAuth } from "@/src/features/auth/AuthContext";
import { ApiError, appointmentApi, authApi, formatApiError } from "@/src/lib/api";
import { readStoredSession, writeStoredSession } from "@/src/lib/authStorage";
import { formatMeetingDuration, sessionJoinState } from "@/src/lib/sessionTiming";
import { tokens } from "@/src/theme/appTheme";
import type { AuthTokens, BackendAppointment } from "@/src/types/auth";

const HEARTBEAT_MS = 30_000;
const LIVE_BG = "#0C111D";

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
    return <LoadingState fullPage label="Preparing your session room…" />;
  }

  if (status === "unauthenticated") {
    return (
      <Stack sx={{ minHeight: "100dvh", alignItems: "center", justifyContent: "center", gap: 2, px: 2, textAlign: "center" }}>
        <Typography variant="h4">Please sign in to join your session</Typography>
        <Button variant="contained" component={NextLink} href="/login">Sign in</Button>
      </Stack>
    );
  }

  const live = phase === "live";

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: live || phase === "connecting" ? LIVE_BG : tokens.bg }}>
      {/* Top bar */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 2, sm: 3 },
          height: 60,
          bgcolor: live ? LIVE_BG : tokens.surface,
          borderBottom: `1px solid ${live ? "rgba(255,255,255,0.08)" : tokens.border}`,
          color: live ? "white" : "text.primary",
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Box sx={{ display: "flex", bgcolor: "white", borderRadius: 1.5, px: live ? 0.75 : 0, py: live ? 0.4 : 0 }}>
            <BrandLogo width={104} />
          </Box>
          {live ? (
            <Typography variant="body2" sx={{ fontWeight: 500, display: { xs: "none", sm: "block" }, color: "rgba(255,255,255,0.8)" }} noWrap>
              Session with {otherParty}
            </Typography>
          ) : null}
        </Stack>
        {live ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 1.25, py: 0.5, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)" }}>
              <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#F04438" }} />
              <Typography variant="body2" sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{formatClock(elapsedSeconds)}</Typography>
            </Stack>
            <Button variant="contained" color="error" size="small" startIcon={<CallEnd />} onClick={() => void leaveSession()}>
              Leave
            </Button>
          </Stack>
        ) : (
          <Button component={NextLink} href={backHref} color="inherit" startIcon={<ArrowBack fontSize="small" />}>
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
          display: live || phase === "connecting" ? "block" : "none",
          "& iframe": { position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 },
        }}
      />

      {phase === "connecting" ? (
        <Stack sx={{ position: "fixed", inset: 0, top: 60, alignItems: "center", justifyContent: "center", gap: 2, color: "white", pointerEvents: "none" }}>
          <CircularProgress size={26} sx={{ color: "white" }} />
          <Typography variant="body2">Connecting to your session…</Typography>
        </Stack>
      ) : null}

      {phase === "lobby" || phase === "ended" ? (
        <Stack sx={{ flex: 1, alignItems: "center", justifyContent: "center", px: 2, py: 4 }}>
          <Paper variant="outlined" sx={{ width: "100%", maxWidth: 480, p: { xs: 3, sm: 4 }, boxShadow: tokens.shadowSm }}>
            {loadError ? (
              <Stack spacing={2}>
                <Alert severity="error">{loadError}</Alert>
                <Button variant="contained" component={NextLink} href={backHref}>Back to dashboard</Button>
              </Stack>
            ) : appointment ? (
              <Stack spacing={3}>
                <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
                  <IconBadge size={48} tone={phase === "ended" ? "success" : "brand"}>
                    {phase === "ended" ? <CheckCircleOutline /> : <VideocamOutlined />}
                  </IconBadge>
                  <Box>
                    <Typography component="h1" variant="h3">
                      {phase === "ended" ? "You have left the session" : `Session with ${otherParty}`}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>{formatDateTime(appointment.starts_at)}</Typography>
                  </Box>
                </Stack>

                {phase === "ended" ? (
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: tokens.surfaceMuted, border: `1px solid ${tokens.border}` }}>
                    <Stack spacing={1}>
                      {[
                        { label: "Time together", value: recordedDuration ?? "Not connected together" },
                        { label: "You were in the room", value: formatMeetingDuration(yourSeconds) ?? "—" },
                        { label: `${otherParty} was in the room`, value: formatMeetingDuration(theirSeconds) ?? "—" },
                      ].map((row) => (
                        <Stack key={row.label} direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
                          <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>{row.value}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5, pt: 1.5, borderTop: `1px solid ${tokens.border}` }}>
                      {appointment.status === "completed"
                        ? "This session is complete and now appears in your history."
                        : "The session completes once both of you have left the room."}
                    </Typography>
                  </Box>
                ) : null}

                {roomError ? <Alert severity="error">{roomError}</Alert> : null}

                {phase === "lobby" ? (
                  joinState === "open" ? (
                    <Stack spacing={1.25}>
                      <Button size="large" variant="contained" fullWidth startIcon={<VideocamOutlined />} onClick={() => void joinSession()}>
                        Join session
                      </Button>
                      <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>
                        Your browser will ask for camera and microphone access. Join and leave times are recorded for both of you.
                      </Typography>
                    </Stack>
                  ) : joinState === "early" ? (
                    <Box sx={{ p: 2, borderRadius: 2, bgcolor: tokens.brandSoft, textAlign: "center" }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "center", color: tokens.brandDark }}>
                        <ScheduleOutlined fontSize="small" />
                        <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>Room opens in {formatClock(opensInSeconds)}</Typography>
                      </Stack>
                      <Typography variant="caption" color="text.secondary">You can join 10 minutes before the start time. Keep this page open.</Typography>
                    </Box>
                  ) : (
                    <Alert severity="info">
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
                  <Button variant="contained" fullWidth component={NextLink} href={backHref}>
                    Back to dashboard
                  </Button>
                )}

                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "center", color: "text.secondary" }}>
                  <LockOutlined sx={{ fontSize: 14 }} />
                  <Typography variant="caption">Private room for you and {otherParty}</Typography>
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
    <AppProviders>
      <SessionRoom />
    </AppProviders>
  );
}

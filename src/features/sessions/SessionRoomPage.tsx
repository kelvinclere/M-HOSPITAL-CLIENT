"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CircleCheck, Clock, Lock, PhoneOff, Video } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge, LoadingState, Notice } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Spinner } from "@/src/components/ui/spinner";
import { useAuth } from "@/src/features/auth/AuthContext";
import { ApiError, appointmentApi, authApi, formatApiError } from "@/src/lib/api";
import { readStoredSession, writeStoredSession } from "@/src/lib/authStorage";
import { formatMeetingDuration, sessionJoinState } from "@/src/lib/sessionTiming";
import { cn } from "@/src/lib/utils";
import type { AuthTokens, BackendAppointment } from "@/src/types/auth";

const HEARTBEAT_MS = 30_000;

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
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-semibold">Please sign in to join your session</h1>
        <Button asChild>
          <NextLink href="/login">Sign in</NextLink>
        </Button>
      </div>
    );
  }

  const live = phase === "live";
  const dark = live || phase === "connecting";

  return (
    <div className={cn("flex min-h-dvh flex-col", dark ? "bg-[#0C111D]" : "bg-background")}>
      {/* Top bar */}
      <div
        className={cn(
          "flex h-[60px] items-center justify-between gap-4 border-b px-4 sm:px-6",
          live ? "border-white/10 bg-[#0C111D] text-white" : "bg-card",
        )}
      >
        <div className="flex min-w-0 items-center gap-4">
          <span className={cn("flex rounded-md bg-white", live && "px-1.5 py-1")}>
            <BrandLogo width={104} />
          </span>
          {live ? <p className="hidden truncate text-sm font-medium text-white/80 sm:block">Session with {otherParty}</p> : null}
        </div>
        {live ? (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-sm font-medium tabular-nums">
              <span className="size-[7px] rounded-full bg-red-500" />
              {formatClock(elapsedSeconds)}
            </span>
            <Button variant="destructive" size="sm" onClick={() => void leaveSession()}>
              <PhoneOff />
              Leave
            </Button>
          </div>
        ) : (
          <Button asChild variant="ghost">
            <NextLink href={backHref}>
              <ArrowLeft />
              Dashboard
            </NextLink>
          </Button>
        )}
      </div>

      {/* Video stays mounted so Jitsi can attach to it while connecting. */}
      <div
        ref={containerRef}
        className={cn("relative flex-1 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full [&_iframe]:border-0", dark ? "block" : "hidden")}
      />

      {phase === "connecting" ? (
        <div className="pointer-events-none fixed inset-0 top-[60px] flex flex-col items-center justify-center gap-4 text-sm text-white">
          <Spinner className="size-6" />
          Connecting to your session…
        </div>
      ) : null}

      {phase === "lobby" || phase === "ended" ? (
        <div className="flex flex-1 items-center justify-center px-4 py-8">
          <div className="w-full max-w-[480px] rounded-xl border bg-card p-6 shadow-xs sm:p-8">
            {loadError ? (
              <div className="flex flex-col gap-4">
                <Notice severity="error">{loadError}</Notice>
                <Button asChild>
                  <NextLink href={backHref}>Back to dashboard</NextLink>
                </Button>
              </div>
            ) : appointment ? (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col items-center gap-4 text-center">
                  <IconBadge size="xl" tone={phase === "ended" ? "success" : "brand"}>
                    {phase === "ended" ? <CircleCheck /> : <Video />}
                  </IconBadge>
                  <div>
                    <h1 className="text-2xl font-semibold">{phase === "ended" ? "You have left the session" : `Session with ${otherParty}`}</h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">{formatDateTime(appointment.starts_at)}</p>
                  </div>
                </div>

                {phase === "ended" ? (
                  <div className="rounded-lg border bg-muted p-4">
                    <dl className="flex flex-col gap-2 text-sm">
                      {[
                        { label: "Time together", value: recordedDuration ?? "Not connected together" },
                        { label: "You were in the room", value: formatMeetingDuration(yourSeconds) ?? "—" },
                        { label: `${otherParty} was in the room`, value: formatMeetingDuration(theirSeconds) ?? "—" },
                      ].map((row) => (
                        <div key={row.label} className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">{row.label}</dt>
                          <dd className="font-medium">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
                      {appointment.status === "completed"
                        ? "This session is complete and now appears in your history."
                        : "The session completes once both of you have left the room."}
                    </p>
                  </div>
                ) : null}

                {roomError ? <Notice severity="error">{roomError}</Notice> : null}

                {phase === "lobby" ? (
                  joinState === "open" ? (
                    <div className="flex flex-col gap-2.5">
                      <Button size="lg" className="w-full" onClick={() => void joinSession()}>
                        <Video />
                        Join session
                      </Button>
                      <p className="text-center text-xs text-muted-foreground">
                        Your browser will ask for camera and microphone access. Join and leave times are recorded for both of you.
                      </p>
                    </div>
                  ) : joinState === "early" ? (
                    <div className="rounded-lg bg-accent p-4 text-center">
                      <p className="flex items-center justify-center gap-2 text-sm font-semibold text-accent-foreground tabular-nums">
                        <Clock className="size-4" />
                        Room opens in {formatClock(opensInSeconds)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">You can join 10 minutes before the start time. Keep this page open.</p>
                    </div>
                  ) : (
                    <Notice severity="info">
                      {appointment.status === "completed"
                        ? "This session has already ended."
                        : appointment.status === "pending_payment"
                          ? "This session has not been confirmed yet."
                          : appointment.session_mode === "physical"
                            ? "This is an in-person session."
                            : "This session is no longer available to join."}
                    </Notice>
                  )
                ) : (
                  <Button asChild className="w-full">
                    <NextLink href={backHref}>Back to dashboard</NextLink>
                  </Button>
                )}

                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" />
                  Private room for you and {otherParty}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SessionRoomPage() {
  return (
      <SessionRoom />
  );
}

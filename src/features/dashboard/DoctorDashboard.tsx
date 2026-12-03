"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import {
  CheckCircleOutline,
  CloseRounded,
  EventAvailableOutlined,
  InboxOutlined,
  ScheduleOutlined,
  ToggleOnOutlined,
  VideocamOutlined,
} from "@mui/icons-material";
import { Alert, Box, Button, Dialog, DialogContent, Grid, IconButton, Stack, TextField, Typography } from "@mui/material";
import { EmptyState, LoadingState, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
import {
  ProgressMetric,
  WorkspaceList,
  backendAppointmentToAppointment,
  formatDisplayDateTime,
  formatFee,
  formatRole,
  getTimeBasedGreetingText,
  statusTone,
  todayLabel,
  useDashboardSummary,
  useNow,
} from "@/src/features/dashboard/shared";
import { notifications, professionalWorkspace } from "@/src/data/platform";
import { appointmentApi, formatApiError, verificationApi } from "@/src/lib/api";
import { formatMeetingDuration, sessionJoinState, sessionRoomHref } from "@/src/lib/sessionTiming";
import { tokens } from "@/src/theme/appTheme";
import type { AuthSession, AuthUser, BackendAppointment, UpdateProfilePayload } from "@/src/types/auth";

export function DoctorDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const now = useNow();
  const [requestedAppointments, setRequestedAppointments] = useState<BackendAppointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [actingAppointmentId, setActingAppointmentId] = useState<string | null>(null);
  const [schedulingAppointmentId, setSchedulingAppointmentId] = useState<string | null>(null);
  const [scheduleFormError, setScheduleFormError] = useState<string | null>(null);
  const [decliningAppointmentId, setDecliningAppointmentId] = useState<string | null>(null);
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>({});
  const [declineFormError, setDeclineFormError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [showAllCleared, setShowAllCleared] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setAppointmentLoadStatus("loading");
      setAppointmentLoadError(null);

      try {
        const records = await appointmentApi.list(accessToken);
        if (!active) return;
        setRequestedAppointments(records);
        setAppointmentLoadStatus("ready");
      } catch (error) {
        if (!active) return;
        setAppointmentLoadError(formatApiError(error));
        setAppointmentLoadStatus("error");
      }
    }

    loadAppointments();

    return () => {
      active = false;
    };
  }, [accessToken]);

  async function refreshAppointments() {
    const records = await appointmentApi.list(accessToken);
    setRequestedAppointments(records);
    setAppointmentLoadStatus("ready");
  }

  function openScheduleDialog(appointment: BackendAppointment) {
    setSchedulingAppointmentId(appointment.id);
    setScheduleFormError(null);
  }

  async function handleAcceptRequest(appointment: BackendAppointment) {
    setActingAppointmentId(appointment.id);
    setActionMessage(null);
    setScheduleFormError(null);

    try {
      // The client chose the session time when booking.
      await appointmentApi.accept(accessToken, appointment.id);
      await refreshAppointments();
      setSchedulingAppointmentId(null);
      setActionMessage(`Request from ${appointment.client.name} accepted.`);
    } catch (error) {
      setScheduleFormError(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  async function handleDeclineRequest(appointment: BackendAppointment) {
    const reason = declineReasons[appointment.id]?.trim();

    if (!reason) {
      setDeclineFormError("Please enter a reason before declining the request.");
      return;
    }

    setActingAppointmentId(appointment.id);
    setActionMessage(null);
    setDeclineFormError(null);

    try {
      await appointmentApi.decline(accessToken, appointment.id, reason);
      await refreshAppointments();
      setDecliningAppointmentId(null);
      setDeclineReasons((current) => ({ ...current, [appointment.id]: "" }));
      setActionMessage(`Request from ${appointment.client.name} declined.`);
    } catch (error) {
      setDeclineFormError(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  async function handleClearSession(appointment: BackendAppointment) {
    setActingAppointmentId(appointment.id);
    setActionMessage(null);

    try {
      await appointmentApi.clear(accessToken, appointment.id);
      await refreshAppointments();
      setActionMessage(`Session for ${appointment.client.name} cleared.`);
    } catch (error) {
      setActionMessage(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  // Confirmed sessions whose room has closed are over and move to the cleared list.
  const isSessionOver = (appointment: BackendAppointment) =>
    appointment.status === "confirmed" && sessionJoinState(appointment, now) === "closed";
  const activeAppointments = requestedAppointments.filter((appointment) =>
    ["pending_payment", "confirmed", "in_progress"].includes(appointment.status) && !isSessionOver(appointment),
  );
  const clearedAppointments = requestedAppointments.filter((appointment) =>
    ["completed", "declined", "cancelled_by_client", "cancelled_by_professional", "no_show"].includes(appointment.status) || isSessionOver(appointment),
  );
  const visibleCleared = showAllCleared ? clearedAppointments : clearedAppointments.slice(0, 5);
  const pendingRequestCount = requestedAppointments.filter((appointment) => appointment.status === "pending_payment").length;
  const scheduledSessionCount = requestedAppointments.filter((appointment) => ["confirmed", "in_progress"].includes(appointment.status)).length;
  const completedSessionCount = requestedAppointments.filter((appointment) => appointment.status === "completed").length;
  const appointmentOutcomeCount = requestedAppointments.filter((appointment) =>
    ["completed", "declined", "cancelled_by_client", "cancelled_by_professional", "no_show"].includes(appointment.status),
  ).length;
  const practiceCompletionRate = dashboardSummary?.completion_rate
    ?? (appointmentOutcomeCount > 0 ? Math.round((completedSessionCount / appointmentOutcomeCount) * 100) : 0);
  const grossEarnings = dashboardSummary?.gross_earnings_cents ?? 0;
  const netEarnings = dashboardSummary?.net_earnings_cents ?? 0;
  const netEarningsRate = grossEarnings > 0 ? Math.round((netEarnings / grossEarnings) * 100) : 0;
  const professionalRating = dashboardSummary?.rating_average ?? user.professional_profile?.rating_average ?? 0;
  const schedulingAppointment = requestedAppointments.find((appointment) => appointment.id === schedulingAppointmentId) ?? null;
  const decliningAppointment = requestedAppointments.find((appointment) => appointment.id === decliningAppointmentId) ?? null;
  const accepting = Boolean(user.professional_profile?.accepting_clients);
  const actionSucceeded = Boolean(actionMessage && (actionMessage.includes("accepted") || actionMessage.includes("declined") || actionMessage.includes("cleared")));

  return (
    <PageContainer>
      <PageHeader
        eyebrow={todayLabel()}
        title={`${getTimeBasedGreetingText(user)}, ${user.full_name}`}
        description="Review requests, prepare sessions, and keep client care moving."
        actions={
          <Button variant="outlined" component={NextLink} href="/profile" startIcon={<ToggleOnOutlined />}>
            {accepting ? "Accepting new clients" : "Not accepting clients"}
          </Button>
        }
      />

      {appointmentLoadStatus === "error" ? <Alert severity="error">{appointmentLoadError}</Alert> : null}
      {actionMessage ? (
        <Alert severity={actionSucceeded ? "success" : "error"} onClose={() => setActionMessage(null)}>
          {actionMessage}
        </Alert>
      ) : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<InboxOutlined />} label="New requests" value={pendingRequestCount} hint="Waiting for your response" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<EventAvailableOutlined />} label="Scheduled" value={scheduledSessionCount} hint="Confirmed and active care" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<CheckCircleOutline />} label="Completed" value={completedSessionCount} hint="Sessions marked complete" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard
            icon={<ScheduleOutlined />}
            label="Net earnings"
            value={formatFee(netEarnings, dashboardSummary?.currency ?? user.professional_profile?.currency)}
            hint={`${netEarningsRate}% of gross after platform fees`}
          />
        </Grid>
      </Grid>

      <Panel title="Practice overview" description="Caseload, outcomes, and reputation at a glance.">
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <ProgressMetric label="Session completion" value={`${practiceCompletionRate}%`} helper="Completed sessions across resolved appointments." progress={practiceCompletionRate} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <ProgressMetric
              label="Clients supported"
              value={(dashboardSummary?.total_clients ?? 0).toString()}
              helper="Distinct clients with completed sessions."
              progress={Math.min((dashboardSummary?.total_clients ?? 0) * 8, 100)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <ProgressMetric
              label="Client rating"
              value={professionalRating > 0 ? `${professionalRating.toFixed(1)} / 5` : "New"}
              helper={`${dashboardSummary?.rating_count ?? user.professional_profile?.rating_count ?? 0} published reviews.`}
              progress={professionalRating > 0 ? professionalRating * 20 : 0}
            />
          </Grid>
        </Grid>
      </Panel>

      <Grid id="appointments" container spacing={2} sx={{ scrollMarginTop: 88 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2}>
            <Panel title="Client requests" description="Accept requests, or decline them with a reason for the client.">
              {appointmentLoadStatus === "loading" ? (
                <LoadingState label="Loading client requests…" />
              ) : activeAppointments.length === 0 ? (
                <EmptyState compact icon={<InboxOutlined />} title="No open requests" description="New client requests will appear here." />
              ) : (
                <RowList>
                  {activeAppointments.map((appointment) => {
                    const displayAppointment = backendAppointmentToAppointment(appointment);
                    const canRespond = appointment.status === "pending_payment";
                    const paymentReceived = appointment.fee_cents === 0 || appointment.payment_status === "paid";
                    const canClear = appointment.status === "confirmed" || appointment.status === "in_progress";
                    const isActing = actingAppointmentId === appointment.id;
                    const joinState = sessionJoinState(appointment, now);

                    return (
                      <Stack key={appointment.id} spacing={1.5}>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-start" } }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{appointment.client.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {displayAppointment.mode} · {displayAppointment.time}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {displayAppointment.reason}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                            {canRespond ? (
                              <StatusPill tone={paymentReceived ? "success" : "warning"} label={paymentReceived ? "Paid" : "Awaiting payment"} />
                            ) : null}
                            <StatusPill tone={statusTone(displayAppointment.status)} label={displayAppointment.status} />
                          </Stack>
                        </Stack>

                        {canRespond || canClear || joinState !== "unavailable" ? (
                          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                            {joinState === "open" ? (
                              <Button size="small" variant="contained" startIcon={<VideocamOutlined />} component={NextLink} href={sessionRoomHref(appointment.id)}>
                                Join session
                              </Button>
                            ) : null}
                            {canRespond ? (
                              <>
                                <Button size="small" variant="contained" disabled={isActing || !paymentReceived} onClick={() => openScheduleDialog(appointment)}>
                                  {paymentReceived ? "Accept" : "Awaiting payment"}
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  disabled={isActing}
                                  onClick={() => {
                                    setDecliningAppointmentId(appointment.id);
                                    setDeclineFormError(null);
                                  }}
                                >
                                  Decline
                                </Button>
                              </>
                            ) : null}
                            {canClear ? (
                              <Button size="small" variant="outlined" disabled={isActing} onClick={() => handleClearSession(appointment)}>
                                {isActing ? "Clearing…" : "Mark as done"}
                              </Button>
                            ) : null}
                            {joinState === "early" ? (
                              <Typography variant="caption" color="text.secondary">
                                Room opens 10 minutes before the start time.
                              </Typography>
                            ) : null}
                          </Stack>
                        ) : null}
                      </Stack>
                    );
                  })}
                </RowList>
              )}
            </Panel>

            <Panel title="Past sessions" description="Completed, declined, cancelled, or cleared sessions.">
              {clearedAppointments.length === 0 ? (
                <EmptyState compact title="No past sessions yet" />
              ) : (
                <RowList>
                  {visibleCleared.map((appointment) => {
                    const displayAppointment = backendAppointmentToAppointment(appointment);
                    const duration = formatMeetingDuration(appointment.meeting?.duration_seconds);
                    const over = isSessionOver(appointment);

                    return (
                      <Stack key={appointment.id} direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{appointment.client.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {displayAppointment.mode} · {displayAppointment.time}
                            {duration ? ` · ${duration}` : ""}
                          </Typography>
                          {displayAppointment.status === "Declined" && displayAppointment.declineReason ? (
                            <Typography variant="caption" color="text.secondary">
                              Reason: {displayAppointment.declineReason}
                            </Typography>
                          ) : null}
                        </Box>
                        <StatusPill tone={over ? "danger" : statusTone(displayAppointment.status)} label={over ? "Not attended" : displayAppointment.status} />
                      </Stack>
                    );
                  })}
                </RowList>
              )}
              {clearedAppointments.length > 5 ? (
                <Box sx={{ textAlign: "center", pt: 1.5 }}>
                  <Button color="inherit" onClick={() => setShowAllCleared((current) => !current)}>
                    {showAllCleared ? "Show fewer" : `Show all ${clearedAppointments.length}`}
                  </Button>
                </Box>
              ) : null}
            </Panel>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2}>
            <WorkspaceList title="Notifications" description="Messages, reminders, and record updates." items={notifications} />
            <WorkspaceList title="Schedule" description="Availability and session preparation." items={professionalWorkspace} />
            <Panel title="Clinical records" description="Private notes and diagnoses stay hidden from clients until a summary is shared.">
              <Stack spacing={1}>
                <Button fullWidth variant="outlined">Update session record</Button>
                <Button fullWidth variant="outlined">Reply to client message</Button>
              </Stack>
            </Panel>
          </Stack>
        </Grid>
      </Grid>

      {/* Accept */}
      <Dialog
        open={Boolean(schedulingAppointment)}
        onClose={() => {
          if (actingAppointmentId) return;
          setSchedulingAppointmentId(null);
          setScheduleFormError(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent sx={{ p: 3 }}>
          {schedulingAppointment ? (
            <Stack spacing={2.5}>
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                <Box>
                  <Typography variant="h5">Accept request</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Accepting confirms the time {schedulingAppointment.client.name} chose and opens a session room.
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  aria-label="Close"
                  disabled={actingAppointmentId === schedulingAppointment.id}
                  onClick={() => {
                    setSchedulingAppointmentId(null);
                    setScheduleFormError(null);
                  }}
                >
                  <CloseRounded fontSize="small" />
                </IconButton>
              </Stack>

              {scheduleFormError ? <Alert severity="error">{scheduleFormError}</Alert> : null}

              <Box sx={{ p: 2, borderRadius: 2, bgcolor: tokens.surfaceMuted, border: `1px solid ${tokens.border}` }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{schedulingAppointment.client.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {backendAppointmentToAppointment(schedulingAppointment).mode} · {formatDisplayDateTime(schedulingAppointment.starts_at)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {backendAppointmentToAppointment(schedulingAppointment).reason}
                </Typography>
              </Box>

              <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
                <Button
                  variant="outlined"
                  color="inherit"
                  disabled={actingAppointmentId === schedulingAppointment.id}
                  onClick={() => {
                    setSchedulingAppointmentId(null);
                    setScheduleFormError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button variant="contained" disabled={actingAppointmentId === schedulingAppointment.id} onClick={() => handleAcceptRequest(schedulingAppointment)}>
                  {actingAppointmentId === schedulingAppointment.id ? "Accepting…" : "Accept request"}
                </Button>
              </Stack>
            </Stack>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Decline */}
      <Dialog
        open={Boolean(decliningAppointment)}
        onClose={() => {
          if (actingAppointmentId) return;
          setDecliningAppointmentId(null);
          setDeclineFormError(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent sx={{ p: 3 }}>
          {decliningAppointment ? (
            <Stack spacing={2.5}>
              <Box>
                <Typography variant="h5">Decline request</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Let {decliningAppointment.client.name} know why you cannot accept this request.
                </Typography>
              </Box>

              {declineFormError ? <Alert severity="error">{declineFormError}</Alert> : null}

              <TextField
                label="Reason"
                multiline
                minRows={4}
                value={declineReasons[decliningAppointment.id] ?? ""}
                onChange={(event) => {
                  setDeclineFormError(null);
                  setDeclineReasons((current) => ({
                    ...current,
                    [decliningAppointment.id]: event.target.value,
                  }));
                }}
                autoFocus
              />

              <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
                <Button
                  variant="outlined"
                  color="inherit"
                  disabled={actingAppointmentId === decliningAppointment.id}
                  onClick={() => {
                    setDecliningAppointmentId(null);
                    setDeclineFormError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  color="error"
                  disabled={actingAppointmentId === decliningAppointment.id}
                  onClick={() => handleDeclineRequest(decliningAppointment)}
                >
                  {actingAppointmentId === decliningAppointment.id ? "Declining…" : "Send decline"}
                </Button>
              </Stack>
            </Stack>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

export function DoctorApprovalPending({
  user,
  accessToken,
  onUpdateProfile,
}: {
  user: AuthUser;
  accessToken: string;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>;
}) {
  const profile = user.professional_profile;
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitMessage, setResubmitMessage] = useState<string | null>(null);
  const [resubmitted, setResubmitted] = useState(false);
  const verificationStatus = resubmitted ? "pending" : profile?.verification_status ?? user.status;
  const isRejected = verificationStatus === "rejected";

  async function handleResubmit(formData: FormData) {
    const reviewNote = String(formData.get("review_note") ?? "").trim();

    setResubmitting(true);
    setResubmitMessage(null);

    try {
      await onUpdateProfile({
        profile: {
          license_number: String(formData.get("license_number") ?? ""),
          headline: String(formData.get("headline") ?? ""),
          location: String(formData.get("location") ?? ""),
          years_experience: Number(formData.get("years_experience") ?? 0),
          virtual_fee_cents: Number(formData.get("virtual_fee_cents") ?? 0),
          physical_fee_cents: Number(formData.get("physical_fee_cents") ?? 0),
          session_duration_minutes: Number(formData.get("session_duration_minutes") ?? 50),
          accepting_clients: false,
        },
      });

      await verificationApi.submit(accessToken, [
        {
          type: "doctor_resubmission",
          note: reviewNote || "Updated doctor details submitted for review.",
          license_number: String(formData.get("license_number") ?? ""),
          submitted_at: new Date().toISOString(),
        },
      ]);

      setResubmitted(true);
      setResubmitMessage("Your updated doctor application has been sent back to the super admin for review.");
    } catch (error) {
      setResubmitMessage(formatApiError(error));
    } finally {
      setResubmitting(false);
    }
  }

  const steps = [
    { label: "Account created", done: true },
    { label: "License review", done: false, current: !isRejected },
    { label: "Workspace unlocked", done: false },
  ];

  return (
    <PageContainer maxWidth={800}>
      <PageHeader
        eyebrow={profile ? formatRole(profile.professional_type) : "Clinician"}
        title={`${getTimeBasedGreetingText(user)}, ${user.full_name}`}
        description={
          isRejected
            ? "Your application was not approved. Update your details and resubmit them for another review."
            : "Your account is waiting for approval. Your workspace and booking profile unlock once a super admin verifies your license."
        }
      />

      <Panel>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="body2" color="text.secondary">Verification status</Typography>
          <StatusPill tone={isRejected ? "danger" : "warning"} label={formatRole(verificationStatus)} />
        </Stack>
        {!isRejected ? (
          <Stack spacing={1.5} sx={{ mt: 2.5, pt: 2.5, borderTop: `1px solid ${tokens.border}` }}>
            {steps.map((step) => (
              <Stack key={step.label} direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Box
                  sx={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                    bgcolor: step.done ? tokens.brand : "transparent",
                    border: step.done ? 0 : `1.5px solid ${step.current ? tokens.brand : tokens.borderStrong}`,
                    color: "white",
                  }}
                >
                  {step.done ? <CheckCircleOutline sx={{ fontSize: 14 }} /> : null}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: step.current ? 600 : 400, color: step.done || step.current ? "text.primary" : "text.secondary" }}>
                  {step.label}
                </Typography>
              </Stack>
            ))}
            <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
              Once approved, you can manage appointments, availability, clinical records, and client messages.
            </Typography>
            {resubmitMessage ? <Alert severity="success">{resubmitMessage}</Alert> : null}
          </Stack>
        ) : null}
      </Panel>

      {isRejected ? (
        <Panel title="Resubmit application" description="Correct your details and add a short note for the reviewer.">
          <Box component="form" action={handleResubmit}>
            <Stack spacing={2.5}>
              {resubmitMessage ? <Alert severity={resubmitted ? "success" : "error"}>{resubmitMessage}</Alert> : null}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth required name="license_number" label="License number" size="small" defaultValue={profile?.license_number ?? ""} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth name="location" label="Location" size="small" defaultValue={profile?.location ?? ""} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField fullWidth name="headline" label="Professional headline" size="small" defaultValue={profile?.headline ?? ""} />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField fullWidth name="years_experience" label="Years experience" type="number" size="small" defaultValue={profile?.years_experience ?? 0} />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField fullWidth name="session_duration_minutes" label="Session minutes" type="number" size="small" defaultValue={profile?.session_duration_minutes ?? 50} />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField fullWidth name="virtual_fee_cents" label="Virtual fee (cents)" type="number" size="small" defaultValue={profile?.virtual_fee_cents ?? 0} />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField fullWidth name="physical_fee_cents" label="Physical fee (cents)" type="number" size="small" defaultValue={profile?.physical_fee_cents ?? 0} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    name="review_note"
                    label="Note for the reviewer"
                    size="small"
                    placeholder="Explain what you corrected or what should be reviewed."
                  />
                </Grid>
              </Grid>
              <Button type="submit" variant="contained" disabled={resubmitting || resubmitted} sx={{ alignSelf: "flex-start" }}>
                {resubmitting ? "Resubmitting…" : resubmitted ? "Submitted for review" : "Resubmit for review"}
              </Button>
            </Stack>
          </Box>
        </Panel>
      ) : null}
    </PageContainer>
  );
}

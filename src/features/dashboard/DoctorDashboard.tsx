"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { CalendarCheck, Check, CircleCheck, Inbox, ToggleRight, Video, Wallet } from "lucide-react";
import {
  EmptyState,
  FormField,
  LoadingState,
  Notice,
  PageContainer,
  PageHeader,
  Panel,
  RowList,
  StatCard,
  StatusPill,
} from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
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
import { cn } from "@/src/lib/utils";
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

  const closeSchedule = () => {
    if (actingAppointmentId) return;
    setSchedulingAppointmentId(null);
    setScheduleFormError(null);
  };
  const closeDecline = () => {
    if (actingAppointmentId) return;
    setDecliningAppointmentId(null);
    setDeclineFormError(null);
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow={todayLabel()}
        title={`${getTimeBasedGreetingText(user)}, ${user.full_name}`}
        description="Review requests, prepare sessions, and keep client care moving."
        actions={
          <Button asChild variant="outline">
            <NextLink href="/profile">
              <ToggleRight className={accepting ? "text-primary" : "text-slate-400"} />
              {accepting ? "Accepting new clients" : "Not accepting clients"}
            </NextLink>
          </Button>
        }
      />

      {appointmentLoadStatus === "error" ? <Notice severity="error">{appointmentLoadError}</Notice> : null}
      {actionMessage ? (
        <Notice severity={actionSucceeded ? "success" : "error"} onDismiss={() => setActionMessage(null)}>
          {actionMessage}
        </Notice>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<Inbox />} label="New requests" value={pendingRequestCount} hint="Waiting for your response" />
        <StatCard icon={<CalendarCheck />} label="Scheduled" value={scheduledSessionCount} hint="Confirmed and active care" />
        <StatCard icon={<CircleCheck />} label="Completed" value={completedSessionCount} hint="Sessions marked complete" />
        <StatCard
          icon={<Wallet />}
          label="Net earnings"
          value={formatFee(netEarnings, dashboardSummary?.currency ?? user.professional_profile?.currency)}
          hint={`${netEarningsRate}% of gross after platform fees`}
        />
      </div>

      <Panel title="Practice overview" description="Caseload, outcomes, and reputation at a glance.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <ProgressMetric label="Session completion" value={`${practiceCompletionRate}%`} helper="Completed sessions across resolved appointments." progress={practiceCompletionRate} />
          <ProgressMetric
            label="Clients supported"
            value={(dashboardSummary?.total_clients ?? 0).toString()}
            helper="Distinct clients with completed sessions."
            progress={Math.min((dashboardSummary?.total_clients ?? 0) * 8, 100)}
          />
          <ProgressMetric
            label="Client rating"
            value={professionalRating > 0 ? `${professionalRating.toFixed(1)} / 5` : "New"}
            helper={`${dashboardSummary?.rating_count ?? user.professional_profile?.rating_count ?? 0} published reviews.`}
            progress={professionalRating > 0 ? professionalRating * 20 : 0}
          />
        </div>
      </Panel>

      <div id="appointments" className="grid scroll-mt-24 items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Panel title="Client requests" description="Accept requests, or decline them with a reason for the client.">
            {appointmentLoadStatus === "loading" ? (
              <LoadingState label="Loading client requests…" />
            ) : activeAppointments.length === 0 ? (
              <EmptyState compact icon={<Inbox />} title="No open requests" description="New client requests will appear here." />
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
                    <div key={appointment.id} className="flex flex-col gap-3">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <div className="min-w-0 text-sm">
                          <p className="font-semibold">{appointment.client.name}</p>
                          <p className="text-muted-foreground">
                            {displayAppointment.mode} · {displayAppointment.time}
                          </p>
                          <p className="text-xs text-muted-foreground">{displayAppointment.reason}</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {canRespond ? (
                            <StatusPill tone={paymentReceived ? "success" : "warning"} label={paymentReceived ? "Paid" : "Awaiting payment"} />
                          ) : null}
                          <StatusPill tone={statusTone(displayAppointment.status)} label={displayAppointment.status} />
                        </div>
                      </div>

                      {canRespond || canClear || joinState !== "unavailable" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {joinState === "open" ? (
                            <Button size="sm" asChild>
                              <NextLink href={sessionRoomHref(appointment.id)}>
                                <Video />
                                Join session
                              </NextLink>
                            </Button>
                          ) : null}
                          {canRespond ? (
                            <>
                              <Button size="sm" disabled={isActing || !paymentReceived} onClick={() => openScheduleDialog(appointment)}>
                                {paymentReceived ? "Accept" : "Awaiting payment"}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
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
                            <Button size="sm" variant="outline" disabled={isActing} onClick={() => handleClearSession(appointment)}>
                              {isActing ? "Clearing…" : "Mark as done"}
                            </Button>
                          ) : null}
                          {joinState === "early" ? (
                            <span className="text-xs text-muted-foreground">Room opens 10 minutes before the start time.</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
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
                    <div key={appointment.id} className="flex items-start justify-between gap-4">
                      <div className="min-w-0 text-sm">
                        <p className="font-semibold">{appointment.client.name}</p>
                        <p className="text-muted-foreground">
                          {displayAppointment.mode} · {displayAppointment.time}
                          {duration ? ` · ${duration}` : ""}
                        </p>
                        {displayAppointment.status === "Declined" && displayAppointment.declineReason ? (
                          <p className="text-xs text-muted-foreground">Reason: {displayAppointment.declineReason}</p>
                        ) : null}
                      </div>
                      <StatusPill tone={over ? "danger" : statusTone(displayAppointment.status)} label={over ? "Not attended" : displayAppointment.status} />
                    </div>
                  );
                })}
              </RowList>
            )}
            {clearedAppointments.length > 5 ? (
              <div className="pt-3 text-center">
                <Button variant="ghost" onClick={() => setShowAllCleared((current) => !current)}>
                  {showAllCleared ? "Show fewer" : `Show all ${clearedAppointments.length}`}
                </Button>
              </div>
            ) : null}
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <WorkspaceList title="Notifications" description="Messages, reminders, and record updates." items={notifications} />
          <WorkspaceList title="Schedule" description="Availability and session preparation." items={professionalWorkspace} />
          <Panel title="Clinical records" description="Private notes and diagnoses stay hidden from clients until a summary is shared.">
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="w-full">Update session record</Button>
              <Button variant="outline" className="w-full">Reply to client message</Button>
            </div>
          </Panel>
        </div>
      </div>

      {/* Accept */}
      <Dialog open={Boolean(schedulingAppointment)} onOpenChange={(open) => !open && closeSchedule()}>
        <DialogContent className="sm:max-w-md" showCloseButton={!actingAppointmentId}>
          {schedulingAppointment ? (
            <>
              <DialogHeader>
                <DialogTitle>Accept request</DialogTitle>
                <DialogDescription>
                  Accepting confirms the time {schedulingAppointment.client.name} chose and opens a session room.
                </DialogDescription>
              </DialogHeader>

              {scheduleFormError ? <Notice severity="error">{scheduleFormError}</Notice> : null}

              <div className="rounded-lg border bg-muted p-4 text-sm">
                <p className="font-semibold">{schedulingAppointment.client.name}</p>
                <p className="text-muted-foreground">
                  {backendAppointmentToAppointment(schedulingAppointment).mode} · {formatDisplayDateTime(schedulingAppointment.starts_at)}
                </p>
                <p className="text-xs text-muted-foreground">{backendAppointmentToAppointment(schedulingAppointment).reason}</p>
              </div>

              <DialogFooter>
                <Button variant="outline" disabled={actingAppointmentId === schedulingAppointment.id} onClick={closeSchedule}>
                  Cancel
                </Button>
                <Button disabled={actingAppointmentId === schedulingAppointment.id} onClick={() => handleAcceptRequest(schedulingAppointment)}>
                  {actingAppointmentId === schedulingAppointment.id ? "Accepting…" : "Accept request"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Decline */}
      <Dialog open={Boolean(decliningAppointment)} onOpenChange={(open) => !open && closeDecline()}>
        <DialogContent className="sm:max-w-md" showCloseButton={!actingAppointmentId}>
          {decliningAppointment ? (
            <>
              <DialogHeader>
                <DialogTitle>Decline request</DialogTitle>
                <DialogDescription>Let {decliningAppointment.client.name} know why you cannot accept this request.</DialogDescription>
              </DialogHeader>

              {declineFormError ? <Notice severity="error">{declineFormError}</Notice> : null}

              <FormField id="decline-reason" label="Reason">
                <Textarea
                  id="decline-reason"
                  rows={4}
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
              </FormField>

              <DialogFooter>
                <Button variant="outline" disabled={actingAppointmentId === decliningAppointment.id} onClick={closeDecline}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={actingAppointmentId === decliningAppointment.id}
                  onClick={() => handleDeclineRequest(decliningAppointment)}
                >
                  {actingAppointmentId === decliningAppointment.id ? "Declining…" : "Send decline"}
                </Button>
              </DialogFooter>
            </>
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
    <PageContainer className="max-w-[800px]">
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
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">Verification status</span>
          <StatusPill tone={isRejected ? "danger" : "warning"} label={formatRole(verificationStatus)} />
        </div>
        {!isRejected ? (
          <div className="mt-5 flex flex-col gap-3 border-t pt-5">
            {steps.map((step) => (
              <div key={step.label} className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full text-white",
                    step.done ? "bg-primary" : step.current ? "border-[1.5px] border-primary" : "border-[1.5px] border-input",
                  )}
                >
                  {step.done ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
                <span className={cn("text-sm", step.current && "font-semibold", !step.done && !step.current && "text-muted-foreground")}>
                  {step.label}
                </span>
              </div>
            ))}
            <p className="pt-2 text-sm text-muted-foreground">
              Once approved, you can manage appointments, availability, clinical records, and client messages.
            </p>
            {resubmitMessage ? <Notice severity="success">{resubmitMessage}</Notice> : null}
          </div>
        ) : null}
      </Panel>

      {isRejected ? (
        <Panel title="Resubmit application" description="Correct your details and add a short note for the reviewer.">
          <form action={handleResubmit} className="flex flex-col gap-5">
            {resubmitMessage ? <Notice severity={resubmitted ? "success" : "error"}>{resubmitMessage}</Notice> : null}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <FormField id="resubmit-license" label="License number" className="col-span-2">
                <Input id="resubmit-license" required name="license_number" defaultValue={profile?.license_number ?? ""} />
              </FormField>
              <FormField id="resubmit-location" label="Location" className="col-span-2">
                <Input id="resubmit-location" name="location" defaultValue={profile?.location ?? ""} />
              </FormField>
              <FormField id="resubmit-headline" label="Professional headline" className="col-span-2 sm:col-span-4">
                <Input id="resubmit-headline" name="headline" defaultValue={profile?.headline ?? ""} />
              </FormField>
              <FormField id="resubmit-years" label="Years experience">
                <Input id="resubmit-years" name="years_experience" type="number" min={0} defaultValue={profile?.years_experience ?? 0} />
              </FormField>
              <FormField id="resubmit-minutes" label="Session minutes">
                <Input id="resubmit-minutes" name="session_duration_minutes" type="number" min={10} defaultValue={profile?.session_duration_minutes ?? 50} />
              </FormField>
              <FormField id="resubmit-virtual-fee" label="Virtual fee (cents)">
                <Input id="resubmit-virtual-fee" name="virtual_fee_cents" type="number" min={0} defaultValue={profile?.virtual_fee_cents ?? 0} />
              </FormField>
              <FormField id="resubmit-physical-fee" label="Physical fee (cents)">
                <Input id="resubmit-physical-fee" name="physical_fee_cents" type="number" min={0} defaultValue={profile?.physical_fee_cents ?? 0} />
              </FormField>
              <FormField id="resubmit-note" label="Note for the reviewer" className="col-span-2 sm:col-span-4">
                <Textarea
                  id="resubmit-note"
                  rows={3}
                  name="review_note"
                  placeholder="Explain what you corrected or what should be reviewed."
                />
              </FormField>
            </div>
            <Button type="submit" disabled={resubmitting || resubmitted} className="self-start">
              {resubmitting ? "Resubmitting…" : resubmitted ? "Submitted for review" : "Resubmit for review"}
            </Button>
          </form>
        </Panel>
      ) : null}
    </PageContainer>
  );
}

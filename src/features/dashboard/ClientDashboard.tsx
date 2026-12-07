"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { CalendarCheck, CalendarDays, CircleCheck, Clock, Hourglass, Lock, MapPin, Video, Wallet } from "lucide-react";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { EmptyState, FormField, LoadingState, Notice, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Progress } from "@/src/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  DateTile,
  appointmentDateParts,
  appointmentSpecialty,
  formatFee,
  getTimeBasedGreetingText,
  needsPayment,
  patientStatus,
  professionalProfileToCard,
  todayLabel,
  useDashboardSummary,
  useNow,
} from "@/src/features/dashboard/shared";
import { appointmentApi, formatApiError, paymentApi, professionalApi, reviewApi } from "@/src/lib/api";
import { formatMeetingDuration, MIN_BOOKING_NOTICE_MS, sessionJoinState, sessionRoomHref, toLocalInputValue } from "@/src/lib/sessionTiming";
import type { AuthUser, BackendAppointment } from "@/src/types/auth";
import type { Professional } from "@/src/types/platform";

type PatientAppointmentTab = "scheduled" | "pending" | "history";

function suggestedStartTime() {
  // Default to the next full hour, one day from now.
  const suggested = new Date(Date.now() + 24 * 60 * 60 * 1000);
  suggested.setMinutes(0, 0, 0);
  return toLocalInputValue(suggested);
}

function AppointmentRow({ appointment, now, onPay }: { appointment: BackendAppointment; now: number; onPay: (appointment: BackendAppointment) => void }) {
  const parts = appointmentDateParts(appointment.starts_at);
  const status = patientStatus(appointment, now);
  const joinState = sessionJoinState(appointment, now);
  const mode = appointment.session_mode === "physical" ? "In person" : "Virtual";
  const duration = formatMeetingDuration(appointment.meeting?.duration_seconds);

  return (
    <div className="flex items-center gap-4">
      <DateTile value={appointment.starts_at} />

      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-semibold">{appointment.professional.name}</p>
        <p className="truncate text-muted-foreground">
          <span className="hidden sm:inline">{appointmentSpecialty(appointment)} · </span>
          {parts ? `${parts.weekday.slice(0, 3)} ${parts.time}` : "Time to be agreed"} · {mode}
        </p>
        {duration ? <p className="text-xs text-muted-foreground">Session lasted {duration}</p> : null}
        {appointment.status === "declined" && appointment.cancellation_reason ? (
          <p className="truncate text-xs text-muted-foreground">Reason: {appointment.cancellation_reason}</p>
        ) : null}
      </div>

      <div className="hidden sm:block">
        <StatusPill tone={status.tone} label={status.label} />
      </div>

      <div className="flex shrink-0 justify-end sm:w-[104px]">
        {needsPayment(appointment) ? (
          <Button size="sm" onClick={() => onPay(appointment)}>
            Pay now
          </Button>
        ) : joinState === "open" ? (
          <Button size="sm" asChild>
            <NextLink href={sessionRoomHref(appointment.id)}>
              <Video />
              Join
            </NextLink>
          </Button>
        ) : joinState === "early" ? (
          <span className="text-right text-xs leading-snug text-muted-foreground">
            Opens 10 min
            <br />
            before start
          </span>
        ) : (
          <div className="sm:hidden">
            <StatusPill tone={status.tone} label={status.label} />
          </div>
        )}
      </div>
    </div>
  );
}

export function ClientDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const now = useNow();
  const [availableDoctors, setAvailableDoctors] = useState<Professional[]>([]);
  const [doctorLoadStatus, setDoctorLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [doctorLoadError, setDoctorLoadError] = useState<string | null>(null);
  const [appointmentRecords, setAppointmentRecords] = useState<BackendAppointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [requestingDoctorId, setRequestingDoctorId] = useState<string | null>(null);
  const [requestConfirmationDoctor, setRequestConfirmationDoctor] = useState<Professional | null>(null);
  const [paymentAppointment, setPaymentAppointment] = useState<BackendAppointment | null>(null);
  const [paymentInitializing, setPaymentInitializing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [ratingAppointment, setRatingAppointment] = useState<BackendAppointment | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);
  const [appointmentTab, setAppointmentTab] = useState<PatientAppointmentTab>("scheduled");
  const [showAllAppointments, setShowAllAppointments] = useState(false);
  const [requestedStartsAt, setRequestedStartsAt] = useState("");
  const [requestDialogError, setRequestDialogError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAvailableDoctors() {
      setDoctorLoadStatus("loading");
      setDoctorLoadError(null);

      try {
        const profiles = await professionalApi.list();
        if (!active) return;
        const doctors = profiles.map(professionalProfileToCard).filter((doctor) => doctor.acceptingClients);
        setAvailableDoctors(doctors);
        setDoctorLoadStatus("ready");

        // Deep link from the directory: /?book=<professional id> opens the booking dialog.
        const bookId = new URLSearchParams(window.location.search).get("book");
        if (bookId) {
          window.history.replaceState(null, "", "/");
          const doctor = doctors.find((item) => item.id === bookId);
          if (doctor) {
            setRequestedStartsAt(suggestedStartTime());
            setRequestConfirmationDoctor(doctor);
          }
        }
      } catch (error) {
        if (!active) return;
        setDoctorLoadError(formatApiError(error));
        setDoctorLoadStatus("error");
      }
    }

    loadAvailableDoctors();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setAppointmentLoadStatus("loading");
      setAppointmentLoadError(null);

      try {
        const records = await appointmentApi.list(accessToken);
        if (!active) return;
        setAppointmentRecords(records);
        setRatingAppointment(records.find((appointment) => appointment.status === "completed" && !appointment.review) ?? null);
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

  function openRequestDialog(professional: Professional) {
    setRequestMessage(null);
    setRequestDialogError(null);
    setRequestedStartsAt(suggestedStartTime());
    setRequestConfirmationDoctor(professional);
  }

  async function handleRequestDoctor(professional: Professional) {
    const startsAt = requestedStartsAt ? new Date(requestedStartsAt) : null;
    if (!startsAt || Number.isNaN(startsAt.getTime())) {
      setRequestDialogError("Please choose a date and time for your session.");
      return null;
    }
    if (startsAt.getTime() < Date.now() + MIN_BOOKING_NOTICE_MS) {
      setRequestDialogError("Sessions must be booked at least 12 hours in advance. Please choose a later time.");
      return null;
    }

    setRequestingDoctorId(professional.id);
    setRequestMessage(null);
    setRequestDialogError(null);
    setAppointmentLoadError(null);

    try {
      const appointment = await appointmentApi.create(accessToken, {
        professional_profile_id: professional.id,
        starts_at: startsAt.toISOString(),
        session_mode: professional.sessionMode === "Physical" ? "physical" : "virtual",
        client_reason: `Service request for ${professional.name}`,
      });
      const records = await appointmentApi.list(accessToken);
      setAppointmentRecords(records);
      setAppointmentLoadStatus("ready");
      setRequestMessage(`Request created for ${professional.name}. Complete payment so the doctor can accept it.`);
      return appointment;
    } catch (error) {
      setRequestDialogError(formatApiError(error));
      return null;
    } finally {
      setRequestingDoctorId(null);
    }
  }

  async function handlePaystackPayment(appointment: BackendAppointment) {
    setPaymentInitializing(true);
    setPaymentError(null);

    try {
      const payment = await paymentApi.initializePaystack(accessToken, appointment.id);
      if (!payment.authorization_url) throw new Error("Paystack did not return a checkout link.");
      window.location.assign(payment.authorization_url);
    } catch (error) {
      setPaymentError(error instanceof Error && error.message.includes("checkout link") ? error.message : formatApiError(error));
      setPaymentInitializing(false);
    }
  }

  async function handleSubmitRating(rating: number, comment: string) {
    if (!ratingAppointment) return;
    setSubmittingRating(true);
    setRatingError(null);

    try {
      await reviewApi.create(accessToken, {
        appointment_id: ratingAppointment.id,
        review: { rating, ...(comment ? { comment } : {}) },
      });
      setRatingAppointment(null);
      const records = await appointmentApi.list(accessToken);
      setAppointmentRecords(records);
    } catch (error) {
      setRatingError(formatApiError(error));
    } finally {
      setSubmittingRating(false);
    }
  }

  const byStartAsc = (a: BackendAppointment, b: BackendAppointment) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
  const isUpcoming = (item: BackendAppointment) => new Date(item.ends_at || item.starts_at).getTime() >= now;
  // Upcoming sessions first (soonest at the top), then older ones (most recent first).
  const byUpcomingFirst = (a: BackendAppointment, b: BackendAppointment) => {
    const aUpcoming = isUpcoming(a);
    if (aUpcoming !== isUpcoming(b)) return aUpcoming ? -1 : 1;
    return aUpcoming ? byStartAsc(a, b) : byStartAsc(b, a);
  };
  // A confirmed session whose room has closed is over, so it belongs in history.
  const isScheduled = (item: BackendAppointment) =>
    item.status === "in_progress" || (item.status === "confirmed" && sessionJoinState(item, now) !== "closed");
  const scheduledRecords = appointmentRecords.filter(isScheduled).sort(byUpcomingFirst);
  const pendingRecords = appointmentRecords.filter((item) => item.status === "pending_payment").sort(byUpcomingFirst);
  const historyRecords = appointmentRecords
    .filter((item) => item.status !== "pending_payment" && !isScheduled(item))
    .sort((a, b) => byStartAsc(b, a));
  const unpaidRecords = pendingRecords.filter(needsPayment);
  const awaitingDoctorCount = pendingRecords.length - unpaidRecords.length;
  const completedAppointmentCount = appointmentRecords.filter((item) => item.status === "completed").length;
  const nextAppointment = scheduledRecords.find((item) => item.status === "in_progress" || isUpcoming(item))
    ?? pendingRecords.find(isUpcoming) ?? null;
  const nextAppointmentParts = appointmentDateParts(nextAppointment?.starts_at);
  const nextAppointmentStatus = nextAppointment ? patientStatus(nextAppointment, now) : null;
  const nextAppointmentJoinState = nextAppointment ? sessionJoinState(nextAppointment, now) : "unavailable";

  const tabRecords = appointmentTab === "scheduled" ? scheduledRecords : appointmentTab === "pending" ? pendingRecords : historyRecords;
  const visibleAppointmentRecords = showAllAppointments ? tabRecords : tabRecords.slice(0, 5);

  const profileChecks = [
    { label: "Full name", done: Boolean(user.full_name) },
    { label: "Email", done: Boolean(user.email) },
    { label: "Phone number", done: Boolean(user.phone_number) },
    { label: "Date of birth", done: Boolean(user.date_of_birth) },
    { label: "Location", done: Boolean(user.client_profile?.location) },
    { label: "Emergency contact name", done: Boolean(user.client_profile?.emergency_contact_name) },
    { label: "Emergency contact phone", done: Boolean(user.client_profile?.emergency_contact_phone) },
  ];
  const missingProfileItems = profileChecks.filter((item) => !item.done);
  const profileCompletion = Math.round(((profileChecks.length - missingProfileItems.length) / profileChecks.length) * 100);
  const unreadCareUpdates = (dashboardSummary?.unread_notifications ?? 0) + (dashboardSummary?.unread_messages ?? 0);
  const visibleDoctors = availableDoctors.slice(0, 3);

  const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openAppointmentTab = (tab: PatientAppointmentTab) => {
    setAppointmentTab(tab);
    setShowAllAppointments(false);
    scrollToSection("appointments");
  };
  const openPayment = (appointment: BackendAppointment) => {
    setPaymentError(null);
    setPaymentAppointment(appointment);
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow={todayLabel()}
        title={`${getTimeBasedGreetingText(user)}, ${user.first_name || user.full_name}`}
        description={
          unreadCareUpdates > 0
            ? `You have ${unreadCareUpdates} unread care update${unreadCareUpdates === 1 ? "" : "s"}.`
            : "Here is an overview of your care."
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <NextLink href="/virtual-care">Wellness check-in</NextLink>
            </Button>
            <Button onClick={() => scrollToSection("care-professionals")}>
              <CalendarDays />
              Book a session
            </Button>
          </>
        }
      />

      {requestMessage ? (
        <Notice severity={requestMessage.startsWith("Request ") ? "success" : "error"} onDismiss={() => setRequestMessage(null)}>
          {requestMessage}
        </Notice>
      ) : null}

      {unpaidRecords.length > 0 ? (
        <div role="status" className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-warning-soft px-4 py-3 text-amber-900 sm:flex-row sm:items-center">
          <Wallet className="hidden size-5 shrink-0 text-warning sm:block" />
          <div className="flex-1 text-sm">
            <p className="font-semibold">
              {unpaidRecords.length === 1 ? "1 session request is waiting for payment" : `${unpaidRecords.length} session requests are waiting for payment`}
            </p>
            <p>Doctors can accept your request once it is paid.</p>
          </div>
          <div className="flex items-center gap-2">
            {unpaidRecords.length > 1 ? (
              <Button size="sm" variant="ghost" className="hover:bg-amber-100" onClick={() => openAppointmentTab("pending")}>
                View all
              </Button>
            ) : null}
            <Button size="sm" onClick={() => openPayment(unpaidRecords[0])}>
              Pay {formatFee(unpaidRecords[0].fee_cents, unpaidRecords[0].currency)}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<CalendarCheck />} label="Scheduled" value={scheduledRecords.length} hint="Confirmed sessions" onClick={() => openAppointmentTab("scheduled")} />
        <StatCard icon={<Wallet />} label="Payment due" value={unpaidRecords.length} hint="Requests to pay for" onClick={() => openAppointmentTab("pending")} />
        <StatCard icon={<Hourglass />} label="Awaiting doctor" value={awaitingDoctorCount} hint="Paid, pending acceptance" onClick={() => openAppointmentTab("pending")} />
        <StatCard icon={<CircleCheck />} label="Completed" value={completedAppointmentCount} hint="Sessions attended" onClick={() => openAppointmentTab("history")} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Next session"
          action={nextAppointmentStatus ? <StatusPill tone={nextAppointmentStatus.tone} label={nextAppointmentStatus.label} /> : undefined}
          className="h-full lg:col-span-2"
        >
          {appointmentLoadStatus === "loading" ? (
            <LoadingState label="Checking your care schedule…" />
          ) : nextAppointment ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-5">
                <DateTile value={nextAppointment.starts_at} size="lg" />
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold">{nextAppointment.professional.name}</h3>
                  <p className="text-sm text-muted-foreground">{appointmentSpecialty(nextAppointment)}</p>
                  <div className="mt-2.5 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:gap-5">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4 text-slate-400" />
                      {nextAppointmentParts ? `${nextAppointmentParts.full} · ${nextAppointmentParts.time}` : "Time to be agreed"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {nextAppointment.session_mode === "physical" ? (
                        <MapPin className="size-4 text-slate-400" />
                      ) : (
                        <Video className="size-4 text-slate-400" />
                      )}
                      {nextAppointment.session_mode === "physical" ? nextAppointment.location || "In-person session" : "Virtual session"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 border-t pt-4 sm:flex-row sm:items-center">
                {needsPayment(nextAppointment) ? (
                  <Button onClick={() => openPayment(nextAppointment)} className="self-start">
                    Pay to confirm
                  </Button>
                ) : nextAppointmentJoinState === "open" ? (
                  <Button asChild className="self-start">
                    <NextLink href={sessionRoomHref(nextAppointment.id)}>
                      <Video />
                      Join session
                    </NextLink>
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {nextAppointment.status === "pending_payment"
                      ? "Waiting for the doctor to accept."
                      : nextAppointment.session_mode === "physical"
                        ? "Please arrive a few minutes early."
                        : "You can join here 10 minutes before the session starts."}
                  </p>
                )}
                <Button
                  variant="ghost"
                  className="self-start"
                  onClick={() => openAppointmentTab(nextAppointment.status === "pending_payment" ? "pending" : "scheduled")}
                >
                  All appointments
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState
              compact
              icon={<CalendarDays />}
              title="No upcoming sessions"
              description="When you are ready, choose a verified professional and request a time that suits you."
              action={
                <Button variant="outline" onClick={() => scrollToSection("care-professionals")}>
                  Find a professional
                </Button>
              }
            />
          )}
        </Panel>

        <Panel title="Your profile" className="h-full [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col">
          <div className="flex flex-1 flex-col gap-4">
            <div>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">{profileCompletion === 100 ? "Complete" : "Profile completion"}</span>
                <span className="font-semibold">{profileCompletion}%</span>
              </div>
              <Progress value={profileCompletion} className="mt-2 h-1.5 bg-slate-100" />
            </div>

            {missingProfileItems.length > 0 ? (
              <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                {missingProfileItems.slice(0, 3).map((item) => (
                  <span key={item.label} className="flex items-center gap-2.5">
                    <span className="size-3.5 shrink-0 rounded-full border-[1.5px] border-input" />
                    Add {item.label.toLowerCase()}
                  </span>
                ))}
                {missingProfileItems.length > 3 ? <span className="pl-6 text-xs">+{missingProfileItems.length - 3} more</span> : null}
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CircleCheck className="size-[18px] text-success" />
                Your providers have what they need.
              </p>
            )}

            <Button variant="outline" asChild className="mt-auto w-full">
              <NextLink href="/profile">{profileCompletion === 100 ? "View profile" : "Update profile"}</NextLink>
            </Button>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
              Clinical notes stay private. Only summaries your provider shares appear here.
            </p>
          </div>
        </Panel>
      </div>

      <Panel id="appointments" title="Appointments" description="Track, pay for, and join your sessions.">
        {appointmentLoadStatus === "error" ? <Notice severity="error" className="mb-4">{appointmentLoadError}</Notice> : null}
        <Tabs
          value={appointmentTab}
          onValueChange={(value) => {
            setAppointmentTab(value as PatientAppointmentTab);
            setShowAllAppointments(false);
          }}
          className="mb-4"
        >
          <TabsList className="max-w-full overflow-x-auto">
            {([
              { value: "scheduled", label: "Scheduled", count: scheduledRecords.length },
              { value: "pending", label: "Pending", count: pendingRecords.length },
              { value: "history", label: "History", count: historyRecords.length },
            ] as const).map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 px-3">
                {tab.label}
                <span className="rounded-sm bg-muted px-1.5 text-xs font-medium text-muted-foreground tabular-nums">{tab.count}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {appointmentLoadStatus === "loading" ? (
          <LoadingState label="Loading your appointments…" />
        ) : tabRecords.length === 0 ? (
          <EmptyState
            compact
            icon={<CalendarDays />}
            title={appointmentTab === "scheduled" ? "No scheduled sessions" : appointmentTab === "pending" ? "No pending requests" : "No past sessions yet"}
            description={appointmentTab === "history" ? "Completed and cancelled sessions will appear here." : "Book a session with a verified professional to get started."}
          />
        ) : (
          <RowList>
            {visibleAppointmentRecords.map((appointment) => (
              <AppointmentRow key={appointment.id} appointment={appointment} now={now} onPay={openPayment} />
            ))}
          </RowList>
        )}

        {tabRecords.length > 5 ? (
          <div className="pt-3 text-center">
            <Button variant="ghost" onClick={() => setShowAllAppointments((current) => !current)}>
              {showAllAppointments ? "Show fewer" : `Show all ${tabRecords.length}`}
            </Button>
          </div>
        ) : null}
      </Panel>

      <section id="care-professionals" className="scroll-mt-24">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Available professionals</h2>
            <p className="text-sm text-muted-foreground">
              {doctorLoadStatus === "ready"
                ? `${availableDoctors.length} verified provider${availableDoctors.length === 1 ? "" : "s"} accepting new clients.`
                : "Verified providers accepting new clients."}
            </p>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <NextLink href="/doctors">Browse all</NextLink>
          </Button>
        </div>

        {doctorLoadStatus === "loading" ? <LoadingState label="Loading available professionals…" /> : null}
        {doctorLoadStatus === "error" ? <Notice severity="error">{doctorLoadError}</Notice> : null}
        {doctorLoadStatus === "ready" && availableDoctors.length === 0 ? (
          <Panel>
            <EmptyState compact title="No professionals are available right now" description="Please check back soon." />
          </Panel>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleDoctors.map((professional) => (
            <ProfessionalCard
              key={professional.id}
              professional={professional}
              onRequest={openRequestDialog}
              requesting={requestingDoctorId === professional.id}
            />
          ))}
        </div>
      </section>

      {/* Booking */}
      <Dialog
        open={Boolean(requestConfirmationDoctor)}
        onOpenChange={(open) => {
          if (!open && !requestingDoctorId) setRequestConfirmationDoctor(null);
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={!requestingDoctorId}>
          <DialogHeader>
            <DialogTitle>Book a session</DialogTitle>
            <DialogDescription>Choose a time that works for you.</DialogDescription>
          </DialogHeader>

          {requestConfirmationDoctor ? (
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Avatar className="size-10">
                <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">{requestConfirmationDoctor.initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{requestConfirmationDoctor.name}</p>
                <p className="text-xs text-muted-foreground">
                  {requestConfirmationDoctor.specialty} · {requestConfirmationDoctor.sessionMode} · {requestConfirmationDoctor.fee}
                </p>
              </div>
            </div>
          ) : null}

          <FormField
            id="booking-starts-at"
            label="Date and time"
            hint="Book at least 12 hours ahead. The room opens 10 minutes before the start time."
          >
            <Input
              id="booking-starts-at"
              type="datetime-local"
              value={requestedStartsAt}
              min={toLocalInputValue(new Date(now + MIN_BOOKING_NOTICE_MS))}
              step={900}
              onChange={(event) => {
                setRequestDialogError(null);
                setRequestedStartsAt(event.target.value);
              }}
            />
          </FormField>

          {requestDialogError ? <Notice severity="error">{requestDialogError}</Notice> : null}

          <DialogFooter>
            <Button variant="outline" disabled={Boolean(requestingDoctorId)} onClick={() => setRequestConfirmationDoctor(null)}>
              Cancel
            </Button>
            <Button
              disabled={Boolean(requestingDoctorId) || !requestConfirmationDoctor}
              onClick={async () => {
                if (!requestConfirmationDoctor) return;
                const appointment = await handleRequestDoctor(requestConfirmationDoctor);
                if (appointment) {
                  setRequestConfirmationDoctor(null);
                  setPaymentError(null);
                  if (appointment.fee_cents > 0) {
                    setPaymentAppointment(appointment);
                  } else {
                    setRequestMessage(`Request sent to ${appointment.professional.name}. No payment is required for this session.`);
                  }
                }
              }}
            >
              {requestingDoctorId ? "Creating request…" : "Continue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment */}
      <Dialog
        open={Boolean(paymentAppointment)}
        onOpenChange={(open) => {
          if (!open && !paymentInitializing) setPaymentAppointment(null);
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={!paymentInitializing}>
          <DialogHeader>
            <DialogTitle>Complete payment</DialogTitle>
            <DialogDescription>
              Pay securely so {paymentAppointment?.professional.name} can accept and schedule your session.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border bg-muted p-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Professional</span>
              <span className="text-right font-medium">{paymentAppointment?.professional.name}</span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-4 border-t pt-2.5">
              <span className="text-muted-foreground">Amount due</span>
              <span className="text-xl font-semibold">{formatFee(paymentAppointment?.fee_cents, paymentAppointment?.currency)}</span>
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
            Card and mobile-money details are entered on Paystack&apos;s secure checkout. Teladoc never stores them.
          </p>

          {paymentError ? <Notice severity="error">{paymentError}</Notice> : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" disabled={paymentInitializing} onClick={() => setPaymentAppointment(null)}>
              Pay later
            </Button>
            <Button
              className="flex-1"
              disabled={paymentInitializing || !paymentAppointment}
              onClick={() => paymentAppointment && void handlePaystackPayment(paymentAppointment)}
            >
              {paymentInitializing ? "Opening Paystack…" : "Pay securely"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SessionRatingDialog
        key={ratingAppointment?.id ?? "dashboard-rating-dialog"}
        open={Boolean(ratingAppointment)}
        appointment={ratingAppointment ? {
          id: ratingAppointment.id,
          professionalName: ratingAppointment.professional.name,
          completedAt: ratingAppointment.completed_at,
        } : null}
        submitting={submittingRating}
        error={ratingError}
        onClose={() => {
          setRatingError(null);
          setRatingAppointment(null);
        }}
        onSubmit={handleSubmitRating}
      />
    </PageContainer>
  );
}

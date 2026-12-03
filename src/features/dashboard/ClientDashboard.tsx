"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import {
  CalendarMonthOutlined,
  CheckCircleOutline,
  EventAvailableOutlined,
  HourglassEmptyOutlined,
  LocationOnOutlined,
  LockOutlined,
  PaymentsOutlined,
  ScheduleOutlined,
  VideocamOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogContent,
  Grid,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { EmptyState, LoadingState, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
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
import { tokens } from "@/src/theme/appTheme";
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
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <DateTile value={appointment.starts_at} />

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
          {appointment.professional.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{appointmentSpecialty(appointment)} · </Box>
          {parts ? `${parts.weekday.slice(0, 3)} ${parts.time}` : "Time to be agreed"} · {mode}
        </Typography>
        {duration ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
            Session lasted {duration}
          </Typography>
        ) : null}
        {appointment.status === "declined" && appointment.cancellation_reason ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }} noWrap>
            Reason: {appointment.cancellation_reason}
          </Typography>
        ) : null}
      </Box>

      <Box sx={{ display: { xs: "none", sm: "block" } }}>
        <StatusPill tone={status.tone} label={status.label} />
      </Box>

      <Box sx={{ width: { xs: "auto", sm: 104 }, display: "flex", justifyContent: "flex-end", flexShrink: 0 }}>
        {needsPayment(appointment) ? (
          <Button size="small" variant="contained" onClick={() => onPay(appointment)}>
            Pay now
          </Button>
        ) : joinState === "open" ? (
          <Button size="small" variant="contained" startIcon={<VideocamOutlined />} component={NextLink} href={sessionRoomHref(appointment.id)}>
            Join
          </Button>
        ) : joinState === "early" ? (
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: "right", lineHeight: 1.35 }}>
            Opens 10 min
            <br />
            before start
          </Typography>
        ) : (
          <Box sx={{ display: { xs: "block", sm: "none" } }}>
            <StatusPill tone={status.tone} label={status.label} />
          </Box>
        )}
      </Box>
    </Stack>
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
            <Button variant="outlined" component={NextLink} href="/virtual-care">
              Wellness check-in
            </Button>
            <Button variant="contained" startIcon={<CalendarMonthOutlined />} onClick={() => scrollToSection("care-professionals")}>
              Book a session
            </Button>
          </>
        }
      />

      {requestMessage ? (
        <Alert severity={requestMessage.startsWith("Request ") ? "success" : "error"} onClose={() => setRequestMessage(null)}>
          {requestMessage}
        </Alert>
      ) : null}

      {unpaidRecords.length > 0 ? (
        <Alert
          severity="warning"
          icon={<PaymentsOutlined fontSize="inherit" />}
          action={
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", pr: 0.5 }}>
              {unpaidRecords.length > 1 ? (
                <Button size="small" color="inherit" onClick={() => openAppointmentTab("pending")}>
                  View all
                </Button>
              ) : null}
              <Button size="small" variant="contained" onClick={() => openPayment(unpaidRecords[0])}>
                Pay {formatFee(unpaidRecords[0].fee_cents, unpaidRecords[0].currency)}
              </Button>
            </Stack>
          }
          sx={{ alignItems: "center" }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {unpaidRecords.length === 1 ? "1 session request is waiting for payment" : `${unpaidRecords.length} session requests are waiting for payment`}
          </Typography>
          <Typography variant="body2">Doctors can accept your request once it is paid.</Typography>
        </Alert>
      ) : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<EventAvailableOutlined />} label="Scheduled" value={scheduledRecords.length} hint="Confirmed sessions" onClick={() => openAppointmentTab("scheduled")} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<PaymentsOutlined />} label="Payment due" value={unpaidRecords.length} hint="Requests to pay for" onClick={() => openAppointmentTab("pending")} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<HourglassEmptyOutlined />} label="Awaiting doctor" value={awaitingDoctorCount} hint="Paid, pending acceptance" onClick={() => openAppointmentTab("pending")} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<CheckCircleOutline />} label="Completed" value={completedAppointmentCount} hint="Sessions attended" onClick={() => openAppointmentTab("history")} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel
            title="Next session"
            action={nextAppointmentStatus ? <StatusPill tone={nextAppointmentStatus.tone} label={nextAppointmentStatus.label} /> : undefined}
            sx={{ height: "100%" }}
          >
            {appointmentLoadStatus === "loading" ? (
              <LoadingState label="Checking your care schedule…" />
            ) : nextAppointment ? (
              <Stack spacing={2.5}>
                <Stack direction="row" spacing={2.5} sx={{ alignItems: "center" }}>
                  <DateTile value={nextAppointment.starts_at} size="lg" />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h4">{nextAppointment.professional.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {appointmentSpecialty(nextAppointment)}
                    </Typography>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 0.5, sm: 2.5 }} sx={{ mt: 1.25, color: "text.secondary" }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        <ScheduleOutlined sx={{ fontSize: 17, color: tokens.textMuted }} />
                        <Typography variant="body2">
                          {nextAppointmentParts ? `${nextAppointmentParts.full} · ${nextAppointmentParts.time}` : "Time to be agreed"}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        {nextAppointment.session_mode === "physical" ? (
                          <LocationOnOutlined sx={{ fontSize: 17, color: tokens.textMuted }} />
                        ) : (
                          <VideocamOutlined sx={{ fontSize: 17, color: tokens.textMuted }} />
                        )}
                        <Typography variant="body2">
                          {nextAppointment.session_mode === "physical" ? nextAppointment.location || "In-person session" : "Virtual session"}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                </Stack>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{ pt: 2, borderTop: `1px solid ${tokens.border}`, alignItems: { sm: "center" }, justifyContent: "space-between" }}
                >
                  {needsPayment(nextAppointment) ? (
                    <Button variant="contained" onClick={() => openPayment(nextAppointment)} sx={{ alignSelf: "flex-start" }}>
                      Pay to confirm
                    </Button>
                  ) : nextAppointmentJoinState === "open" ? (
                    <Button
                      variant="contained"
                      startIcon={<VideocamOutlined />}
                      component={NextLink}
                      href={sessionRoomHref(nextAppointment.id)}
                      sx={{ alignSelf: "flex-start" }}
                    >
                      Join session
                    </Button>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {nextAppointment.status === "pending_payment"
                        ? "Waiting for the doctor to accept."
                        : nextAppointment.session_mode === "physical"
                          ? "Please arrive a few minutes early."
                          : "You can join here 10 minutes before the session starts."}
                    </Typography>
                  )}
                  <Button
                    color="inherit"
                    onClick={() => openAppointmentTab(nextAppointment.status === "pending_payment" ? "pending" : "scheduled")}
                    sx={{ alignSelf: "flex-start" }}
                  >
                    All appointments
                  </Button>
                </Stack>
              </Stack>
            ) : (
              <EmptyState
                compact
                icon={<CalendarMonthOutlined />}
                title="No upcoming sessions"
                description="When you are ready, choose a verified professional and request a time that suits you."
                action={
                  <Button variant="outlined" onClick={() => scrollToSection("care-professionals")}>
                    Find a professional
                  </Button>
                }
              />
            )}
          </Panel>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel title="Your profile" sx={{ height: "100%" }}>
            <Stack spacing={2} sx={{ height: "100%" }}>
              <Box>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline" }}>
                  <Typography variant="body2" color="text.secondary">
                    {profileCompletion === 100 ? "Complete" : "Profile completion"}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {profileCompletion}%
                  </Typography>
                </Stack>
                <LinearProgress variant="determinate" value={profileCompletion} sx={{ mt: 1 }} />
              </Box>

              {missingProfileItems.length > 0 ? (
                <Stack spacing={0.75}>
                  {missingProfileItems.slice(0, 3).map((item) => (
                    <Stack key={item.label} direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                      <Box sx={{ width: 14, height: 14, borderRadius: "50%", border: `1.5px solid ${tokens.borderStrong}`, flexShrink: 0 }} />
                      <Typography variant="body2" color="text.secondary">
                        Add {item.label.toLowerCase()}
                      </Typography>
                    </Stack>
                  ))}
                  {missingProfileItems.length > 3 ? (
                    <Typography variant="caption" color="text.secondary" sx={{ pl: 3.25 }}>
                      +{missingProfileItems.length - 3} more
                    </Typography>
                  ) : null}
                </Stack>
              ) : (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <CheckCircleOutline sx={{ color: "success.main", fontSize: 18 }} />
                  <Typography variant="body2" color="text.secondary">
                    Your providers have what they need.
                  </Typography>
                </Stack>
              )}

              <Button fullWidth variant="outlined" component={NextLink} href="/profile" sx={{ mt: "auto !important" }}>
                {profileCompletion === 100 ? "View profile" : "Update profile"}
              </Button>
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                <LockOutlined sx={{ color: tokens.textMuted, fontSize: 15, mt: 0.2 }} />
                <Typography variant="caption" color="text.secondary">
                  Clinical notes stay private. Only summaries your provider shares appear here.
                </Typography>
              </Stack>
            </Stack>
          </Panel>
        </Grid>
      </Grid>

      <Panel id="appointments" title="Appointments" description="Track, pay for, and join your sessions.">
        {appointmentLoadStatus === "error" ? <Alert severity="error" sx={{ mb: 2 }}>{appointmentLoadError}</Alert> : null}
        <Tabs
          value={appointmentTab}
          onChange={(_, value: PatientAppointmentTab) => {
            setAppointmentTab(value);
            setShowAllAppointments(false);
          }}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ borderBottom: `1px solid ${tokens.border}`, mb: 2, mt: -1 }}
        >
          {([
            { value: "scheduled", label: "Scheduled", count: scheduledRecords.length },
            { value: "pending", label: "Pending", count: pendingRecords.length },
            { value: "history", label: "History", count: historyRecords.length },
          ] as const).map((tab) => (
            <Tab
              key={tab.value}
              value={tab.value}
              label={
                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                  <span>{tab.label}</span>
                  <Box component="span" sx={{ px: 0.75, borderRadius: 1, fontSize: 12, fontWeight: 500, bgcolor: "#F2F4F7", color: "text.secondary" }}>
                    {tab.count}
                  </Box>
                </Stack>
              }
            />
          ))}
        </Tabs>

        {appointmentLoadStatus === "loading" ? (
          <LoadingState label="Loading your appointments…" />
        ) : tabRecords.length === 0 ? (
          <EmptyState
            compact
            icon={<CalendarMonthOutlined />}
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
          <Box sx={{ textAlign: "center", pt: 1.5 }}>
            <Button color="inherit" onClick={() => setShowAllAppointments((current) => !current)}>
              {showAllAppointments ? "Show fewer" : `Show all ${tabRecords.length}`}
            </Button>
          </Box>
        ) : null}
      </Panel>

      <Box id="care-professionals" sx={{ scrollMarginTop: 88 }}>
        <Stack direction="row" spacing={2} sx={{ mb: 2, justifyContent: "space-between", alignItems: "flex-end" }}>
          <Box>
            <Typography variant="h5" component="h2">
              Available professionals
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {doctorLoadStatus === "ready"
                ? `${availableDoctors.length} verified provider${availableDoctors.length === 1 ? "" : "s"} accepting new clients.`
                : "Verified providers accepting new clients."}
            </Typography>
          </Box>
          <Button variant="outlined" component={NextLink} href="/doctors" sx={{ flexShrink: 0 }}>
            Browse all
          </Button>
        </Stack>

        {doctorLoadStatus === "loading" ? <LoadingState label="Loading available professionals…" /> : null}
        {doctorLoadStatus === "error" ? <Alert severity="error">{doctorLoadError}</Alert> : null}
        {doctorLoadStatus === "ready" && availableDoctors.length === 0 ? (
          <Panel>
            <EmptyState compact title="No professionals are available right now" description="Please check back soon." />
          </Panel>
        ) : null}

        <Grid container spacing={2}>
          {visibleDoctors.map((professional) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={professional.id}>
              <ProfessionalCard professional={professional} onRequest={openRequestDialog} requesting={requestingDoctorId === professional.id} />
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Booking */}
      <Dialog
        open={Boolean(requestConfirmationDoctor)}
        onClose={() => {
          if (!requestingDoctorId) setRequestConfirmationDoctor(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h5">Book a session</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Choose a time that works for you.
              </Typography>
            </Box>

            {requestConfirmationDoctor ? (
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", p: 1.5, borderRadius: 2, border: `1px solid ${tokens.border}` }}>
                <Avatar>{requestConfirmationDoctor.initials}</Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {requestConfirmationDoctor.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {requestConfirmationDoctor.specialty} · {requestConfirmationDoctor.sessionMode} · {requestConfirmationDoctor.fee}
                  </Typography>
                </Box>
              </Stack>
            ) : null}

            <TextField
              fullWidth
              label="Date and time"
              type="datetime-local"
              value={requestedStartsAt}
              onChange={(event) => {
                setRequestDialogError(null);
                setRequestedStartsAt(event.target.value);
              }}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: toLocalInputValue(new Date(now + MIN_BOOKING_NOTICE_MS)), step: 900 },
              }}
              helperText="Book at least 12 hours ahead. The room opens 10 minutes before the start time."
            />

            {requestDialogError ? <Alert severity="error">{requestDialogError}</Alert> : null}

            <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
              <Button variant="outlined" color="inherit" disabled={Boolean(requestingDoctorId)} onClick={() => setRequestConfirmationDoctor(null)}>
                Cancel
              </Button>
              <Button
                variant="contained"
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
            </Stack>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* Payment */}
      <Dialog
        open={Boolean(paymentAppointment)}
        onClose={() => {
          if (!paymentInitializing) setPaymentAppointment(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h5">Complete payment</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Pay securely so {paymentAppointment?.professional.name} can accept and schedule your session.
              </Typography>
            </Box>

            <Box sx={{ p: 2, borderRadius: 2, bgcolor: tokens.surfaceMuted, border: `1px solid ${tokens.border}` }}>
              <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
                <Typography variant="body2" color="text.secondary">Professional</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500, textAlign: "right" }}>{paymentAppointment?.professional.name}</Typography>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, alignItems: "baseline", mt: 1.25, pt: 1.25, borderTop: `1px solid ${tokens.border}` }}>
                <Typography variant="body2" color="text.secondary">Amount due</Typography>
                <Typography variant="h4">{formatFee(paymentAppointment?.fee_cents, paymentAppointment?.currency)}</Typography>
              </Stack>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
              <LockOutlined sx={{ color: tokens.textMuted, fontSize: 16, mt: 0.2 }} />
              <Typography variant="caption" color="text.secondary">
                Card and mobile-money details are entered on Paystack&apos;s secure checkout. Teladoc never stores them.
              </Typography>
            </Stack>

            {paymentError ? <Alert severity="error">{paymentError}</Alert> : null}

            <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1}>
              <Button fullWidth variant="outlined" color="inherit" disabled={paymentInitializing} onClick={() => setPaymentAppointment(null)}>
                Pay later
              </Button>
              <Button
                fullWidth
                variant="contained"
                disabled={paymentInitializing || !paymentAppointment}
                onClick={() => paymentAppointment && void handlePaystackPayment(paymentAppointment)}
              >
                {paymentInitializing ? "Opening Paystack…" : "Pay securely"}
              </Button>
            </Stack>
          </Stack>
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

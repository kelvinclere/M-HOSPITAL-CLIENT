"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import {
  ArrowBack,
  CalendarMonth,
  CheckCircle,
  History,
  LocationOn,
  Login,
  Paid,
  Person,
  Psychology,
  Search,
  Star,
  Videocam,
} from "@mui/icons-material";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  Divider,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { appointmentApi, formatApiError, reviewApi } from "@/src/lib/api";
import { appTheme } from "@/src/theme/appTheme";
import type { BackendAppointment } from "@/src/types/auth";

type HistoryRange = "All time" | "Last 30 days" | "Last 90 days";

function formatDateTime(value?: string | null) {
  if (!value) return "Completion time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatFee(cents: number, currency: string) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");
}

function SessionHistoryCard({
  appointment,
  isClient,
  onRate,
}: {
  appointment: BackendAppointment;
  isClient: boolean;
  onRate: (appointment: BackendAppointment) => void;
}) {
  const participantName = isClient ? appointment.professional.name : appointment.client.name;
  const subtitle = isClient
    ? appointment.professional.headline || appointment.professional.professional_type.replaceAll("_", " ")
    : "Client";

  return (
    <Card sx={{ borderRadius: 3, border: "1px solid rgba(20,33,61,0.08)", boxShadow: "0 14px 36px rgba(20,33,61,0.07)", overflow: "hidden" }}>
      <Box sx={{ height: 5, background: appointment.review ? "linear-gradient(90deg, #115E59, #1A8D85)" : "linear-gradient(90deg, #F09537, #FFD29D)" }} />
      <CardContent sx={{ p: { xs: 2.25, md: 2.75 }, "&:last-child": { pb: { xs: 2.25, md: 2.75 } } }}>
        <Grid container spacing={2.5} sx={{ alignItems: "center" }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Stack direction="row" spacing={1.75} sx={{ alignItems: "flex-start" }}>
              <Avatar sx={{ width: 52, height: 52, bgcolor: isClient ? "primary.main" : "#2563A9", fontWeight: 850 }}>
                {initials(participantName)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Typography variant="h6">{participantName}</Typography>
                  <Chip icon={<CheckCircle />} label="Completed" color="success" size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ textTransform: "capitalize" }}>{subtitle}</Typography>
                <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 1.2, flexWrap: "wrap" }}>
                  <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
                    <CalendarMonth sx={{ fontSize: 18, color: "primary.main" }} />
                    <Typography variant="body2" color="text.secondary">{formatDateTime(appointment.completed_at ?? appointment.ends_at)}</Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
                    {appointment.session_mode === "virtual" ? <Videocam sx={{ fontSize: 18, color: "primary.main" }} /> : <LocationOn sx={{ fontSize: 18, color: "primary.main" }} />}
                    <Typography variant="body2" color="text.secondary">{appointment.session_mode === "virtual" ? "Virtual session" : appointment.location || "Physical session"}</Typography>
                  </Stack>
                </Stack>
                {appointment.client_reason ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.2, lineHeight: 1.6 }}>
                    {appointment.client_reason}
                  </Typography>
                ) : null}
              </Box>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Paper variant="outlined" sx={{ p: 1.75, bgcolor: "#F8FAFB", borderColor: "rgba(20,33,61,0.07)", boxShadow: "none" }}>
              <Stack spacing={1.3}>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
                  <Stack direction="row" spacing={0.7} sx={{ alignItems: "center" }}>
                    <Paid sx={{ color: "primary.main", fontSize: 19 }} />
                    <Typography variant="body2" color="text.secondary">Session fee</Typography>
                  </Stack>
                  <Typography sx={{ fontWeight: 850 }}>{formatFee(appointment.fee_cents, appointment.currency)}</Typography>
                </Stack>
                <Divider />
                {appointment.review ? (
                  <Stack spacing={0.5}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star key={index} sx={{ fontSize: 19, color: index < appointment.review!.rating ? "secondary.main" : "rgba(20,33,61,0.16)" }} />
                      ))}
                      <Typography variant="body2" sx={{ ml: 0.5, fontWeight: 800 }}>{appointment.review.rating}/5</Typography>
                    </Stack>
                    {appointment.review.comment ? <Typography variant="caption" color="text.secondary">“{appointment.review.comment}”</Typography> : null}
                  </Stack>
                ) : isClient ? (
                  <Button fullWidth variant="contained" color="secondary" startIcon={<Star />} onClick={() => onRate(appointment)}>
                    Rate this doctor
                  </Button>
                ) : (
                  <Typography variant="body2" color="text.secondary">No client rating submitted.</Typography>
                )}
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}

function CompletedSessionsContent() {
  const { session, status } = useAuth();
  const [appointments, setAppointments] = useState<BackendAppointment[]>([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<HistoryRange>("All time");
  const [ratingAppointment, setRatingAppointment] = useState<BackendAppointment | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [filterReferenceTime] = useState(() => Date.now());
  const isClient = session?.user.role === "client";
  const supportedRole = isClient || session?.user.role === "professional";

  useEffect(() => {
    if (!session || !supportedRole) return;
    let active = true;
    appointmentApi.listCompleted(session.tokens.access_token)
      .then((records) => {
        if (!active) return;
        setAppointments(records);
        setLoadStatus("ready");
        if (session.user.role === "client") {
          setRatingAppointment(records.find((appointment) => !appointment.review) ?? null);
        }
      })
      .catch((loadError) => {
        if (!active) return;
        setError(formatApiError(loadError));
        setLoadStatus("error");
      });

    return () => {
      active = false;
    };
  }, [session, supportedRole]);

  const filteredAppointments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const cutoff = range === "Last 30 days" ? 30 : range === "Last 90 days" ? 90 : null;

    return appointments.filter((appointment) => {
      const participantName = isClient ? appointment.professional.name : appointment.client.name;
      const matchesQuery = !normalizedQuery || [participantName, appointment.client_reason ?? "", appointment.professional.headline ?? ""]
        .some((value) => value.toLowerCase().includes(normalizedQuery));
      const completedAt = new Date(appointment.completed_at ?? appointment.ends_at).getTime();
      const matchesRange = cutoff === null || completedAt >= filterReferenceTime - cutoff * 24 * 60 * 60 * 1000;
      return matchesQuery && matchesRange;
    });
  }, [appointments, filterReferenceTime, isClient, query, range]);

  async function submitRating(rating: number, comment: string) {
    if (!session || !ratingAppointment) return;
    setSubmittingRating(true);
    setRatingError(null);

    try {
      const review = await reviewApi.create(session.tokens.access_token, {
        appointment_id: ratingAppointment.id,
        review: { rating, ...(comment ? { comment } : {}) },
      });
      setAppointments((current) => current.map((appointment) =>
        appointment.id === ratingAppointment.id ? { ...appointment, review } : appointment,
      ));
      setRatingAppointment(null);
    } catch (submitError) {
      setRatingError(formatApiError(submitError));
    } finally {
      setSubmittingRating(false);
    }
  }

  if (status === "loading") {
    return (
      <Stack spacing={1.5} sx={{ minHeight: "100dvh", alignItems: "center", justifyContent: "center" }}>
        <CircularProgress />
        <Typography color="text.secondary">Restoring your care workspace...</Typography>
      </Stack>
    );
  }

  if (!session) {
    return (
      <Container maxWidth="sm" sx={{ py: 12 }}>
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <History sx={{ color: "primary.main", fontSize: 48 }} />
          <Typography variant="h4" sx={{ mt: 1.5 }}>Sign in to view session history</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Completed sessions are private and only visible inside your secure workspace.</Typography>
          <Button component={NextLink} href="/login" variant="contained" startIcon={<Login />}>Sign in</Button>
        </Paper>
      </Container>
    );
  }

  if (!supportedRole) {
    return <Container maxWidth="sm" sx={{ py: 12 }}><Alert severity="info">Completed session history is currently available to clients and professionals.</Alert></Container>;
  }

  const virtualCount = appointments.filter((appointment) => appointment.session_mode === "virtual").length;
  const ratedCount = appointments.filter((appointment) => Boolean(appointment.review)).length;
  const uniqueParticipants = new Set(appointments.map((appointment) => isClient ? appointment.professional.id : appointment.client.id)).size;

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "#F5F8F8" }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid rgba(20,33,61,0.08)", bgcolor: "rgba(255,255,255,0.94)", backdropFilter: "blur(14px)" }}>
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ gap: 2, minHeight: 72 }}>
            <Box sx={{ flexGrow: 1, display: "flex" }}><BrandLogo width={148} priority /></Box>
            <Button component={NextLink} href="/" color="inherit" startIcon={<ArrowBack />}>Dashboard</Button>
          </Toolbar>
        </Container>
      </AppBar>

      <Box sx={{ py: { xs: 5, md: 7 }, color: "white", background: "radial-gradient(circle at 82% 12%, rgba(240,149,55,0.23), transparent 24%), linear-gradient(120deg, #115E59 0%, #0B4642 65%, #14213D 120%)" }}>
        <Container maxWidth="lg">
          <Stack spacing={1.4}>
            <Chip icon={<History />} label={isClient ? "Your care history" : "Clinical session history"} sx={{ width: "fit-content", bgcolor: "rgba(255,255,255,0.12)", color: "white", "& .MuiChip-icon": { color: "secondary.main" } }} />
            <Typography variant="h2" sx={{ color: "white" }}>Completed sessions</Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.7)", maxWidth: 680, fontSize: 17 }}>
              {isClient ? "Revisit your completed care sessions and share feedback with the professionals who supported you." : "Review completed client sessions and the feedback shared about your care."}
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5 } }}>
        <Stack spacing={3}>
          <Grid container spacing={1.5} sx={{ mt: { xs: -7, md: -8 } }}>
            {[
              { icon: <CheckCircle />, label: "Completed", value: appointments.length.toString(), color: "#115E59" },
              { icon: <Videocam />, label: "Virtual sessions", value: virtualCount.toString(), color: "#2563A9" },
              { icon: isClient ? <Psychology /> : <Person />, label: isClient ? "Professionals" : "Clients supported", value: uniqueParticipants.toString(), color: "#7353A6" },
              { icon: <Star />, label: isClient ? "Sessions rated" : "Ratings received", value: ratedCount.toString(), color: "#C66A12" },
            ].map((item) => (
              <Grid size={{ xs: 6, md: 3 }} key={item.label}>
                <Paper sx={{ p: 2, height: "100%", border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 14px 34px rgba(20,33,61,0.1)" }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                    <Avatar sx={{ bgcolor: `${item.color}18`, color: item.color }}>{item.icon}</Avatar>
                    <Box><Typography variant="h5">{item.value}</Typography><Typography variant="caption" color="text.secondary">{item.label}</Typography></Box>
                  </Stack>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ p: 2, border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 10px 28px rgba(20,33,61,0.055)" }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" }, justifyContent: "space-between" }}>
              <TextField
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isClient ? "Search doctor or session reason" : "Search client or session reason"}
                size="small"
                sx={{ width: { xs: "100%", md: 390 } }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search color="primary" /></InputAdornment> } }}
              />
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                {(["All time", "Last 30 days", "Last 90 days"] as HistoryRange[]).map((item) => (
                  <Chip key={item} label={item} clickable onClick={() => setRange(item)} color={range === item ? "primary" : "default"} variant={range === item ? "filled" : "outlined"} />
                ))}
              </Stack>
            </Stack>
          </Paper>

          {loadStatus === "loading" ? <Paper sx={{ p: 5, textAlign: "center" }}><CircularProgress size={28} /><Typography color="text.secondary" sx={{ mt: 1.5 }}>Loading completed sessions...</Typography></Paper> : null}
          {loadStatus === "error" ? <Alert severity="error">{error}</Alert> : null}
          {loadStatus === "ready" && filteredAppointments.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 5, textAlign: "center", borderStyle: "dashed", boxShadow: "none" }}>
              <History sx={{ color: "primary.main", fontSize: 42 }} />
              <Typography variant="h6" sx={{ mt: 1 }}>No completed sessions found</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>Completed care sessions will appear here automatically.</Typography>
            </Paper>
          ) : null}

          <Stack spacing={1.75}>
            {filteredAppointments.map((appointment) => (
              <SessionHistoryCard key={appointment.id} appointment={appointment} isClient={isClient} onRate={(selected) => { setRatingError(null); setRatingAppointment(selected); }} />
            ))}
          </Stack>
        </Stack>
      </Container>

      <SessionRatingDialog
        key={ratingAppointment?.id ?? "rating-dialog"}
        open={Boolean(ratingAppointment)}
        appointment={ratingAppointment ? { id: ratingAppointment.id, professionalName: ratingAppointment.professional.name, completedAt: ratingAppointment.completed_at } : null}
        submitting={submittingRating}
        error={ratingError}
        onClose={() => { setRatingError(null); setRatingAppointment(null); }}
        onSubmit={submitRating}
      />
    </Box>
  );
}

export function CompletedSessionsPage() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <AuthProvider>
        <CompletedSessionsContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

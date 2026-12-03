"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { CheckCircleOutline, HistoryOutlined, PeopleOutline, Search, Star, StarBorderRounded, VideocamOutlined } from "@mui/icons-material";
import { Alert, Avatar, Box, Button, Grid, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { AppProviders, SiteFrame } from "@/src/components/AppShell";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { EmptyState, LoadingState, PageContainer, PageHeader, Panel, RowList, StatCard } from "@/src/components/ui-kit";
import { useAuth } from "@/src/features/auth/AuthContext";
import { appointmentApi, formatApiError, reviewApi } from "@/src/lib/api";
import { tokens } from "@/src/theme/appTheme";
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

function SessionHistoryRow({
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
    : appointment.client_reason || "Client";
  const mode = appointment.session_mode === "virtual" ? "Virtual" : appointment.location || "In person";

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
        <Avatar sx={{ width: 38, height: 38, fontSize: 13 }}>{initials(participantName)}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {participantName}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ textTransform: isClient ? "capitalize" : "none" }}>
            {subtitle}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ width: { sm: 200 }, flexShrink: 0, pl: { xs: 6.75, sm: 0 } }}>
        <Typography variant="body2">{formatDateTime(appointment.completed_at ?? appointment.ends_at)}</Typography>
        <Typography variant="caption" color="text.secondary">
          {mode} · {formatFee(appointment.fee_cents, appointment.currency)}
        </Typography>
      </Box>

      <Box sx={{ width: { sm: 150 }, flexShrink: 0, display: "flex", justifyContent: { sm: "flex-end" }, pl: { xs: 6.75, sm: 0 } }}>
        {appointment.review ? (
          <Box sx={{ textAlign: { sm: "right" } }}>
            <Stack direction="row" spacing={0.25} sx={{ alignItems: "center", justifyContent: { sm: "flex-end" } }}>
              {Array.from({ length: 5 }, (_, index) =>
                index < appointment.review!.rating ? (
                  <Star key={index} sx={{ fontSize: 16, color: "#F5A524" }} />
                ) : (
                  <StarBorderRounded key={index} sx={{ fontSize: 16, color: tokens.borderStrong }} />
                ),
              )}
            </Stack>
            {appointment.review.comment ? (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", maxWidth: 150 }}>
                “{appointment.review.comment}”
              </Typography>
            ) : null}
          </Box>
        ) : isClient ? (
          <Button size="small" variant="outlined" onClick={() => onRate(appointment)}>
            Rate session
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Not rated
          </Typography>
        )}
      </Box>
    </Stack>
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
    return <LoadingState label="Restoring your care workspace…" />;
  }

  if (!session) {
    return (
      <PageContainer maxWidth={560}>
        <Panel>
          <EmptyState
            icon={<HistoryOutlined />}
            title="Sign in to view session history"
            description="Completed sessions are private and only visible inside your secure workspace."
            action={
              <Button component={NextLink} href="/login" variant="contained">
                Sign in
              </Button>
            }
          />
        </Panel>
      </PageContainer>
    );
  }

  if (!supportedRole) {
    return (
      <PageContainer maxWidth={560}>
        <Alert severity="info">Completed session history is currently available to clients and professionals.</Alert>
      </PageContainer>
    );
  }

  const virtualCount = appointments.filter((appointment) => appointment.session_mode === "virtual").length;
  const ratedCount = appointments.filter((appointment) => Boolean(appointment.review)).length;
  const uniqueParticipants = new Set(appointments.map((appointment) => isClient ? appointment.professional.id : appointment.client.id)).size;

  return (
    <PageContainer>
      <PageHeader
        title="Session history"
        description={
          isClient
            ? "Revisit your completed sessions and share feedback with the professionals who supported you."
            : "Review completed client sessions and the feedback shared about your care."
        }
      />

      <Grid container spacing={2}>
        {[
          { icon: <CheckCircleOutline />, label: "Completed", value: appointments.length },
          { icon: <VideocamOutlined />, label: "Virtual sessions", value: virtualCount },
          { icon: <PeopleOutline />, label: isClient ? "Professionals" : "Clients supported", value: uniqueParticipants },
          { icon: <Star />, label: isClient ? "Sessions rated" : "Ratings received", value: ratedCount },
        ].map((item) => (
          <Grid size={{ xs: 6, md: 3 }} key={item.label}>
            <StatCard icon={item.icon} label={item.label} value={item.value} />
          </Grid>
        ))}
      </Grid>

      <Panel padded={false}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{ p: 2, alignItems: { md: "center" }, justifyContent: "space-between", borderBottom: `1px solid ${tokens.border}` }}
        >
          <TextField
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isClient ? "Search professional or reason" : "Search client or reason"}
            size="small"
            sx={{ width: { xs: "100%", md: 340 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" sx={{ color: tokens.textMuted }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <ToggleButtonGroup
            exclusive
            size="small"
            value={range}
            onChange={(_, value: HistoryRange | null) => value && setRange(value)}
            aria-label="Time range"
            sx={{
              "& .MuiToggleButton-root": { textTransform: "none", px: 1.5, fontWeight: 500, color: "text.secondary", borderColor: tokens.borderStrong },
              "& .Mui-selected": { color: `${tokens.brandDark} !important`, bgcolor: `${tokens.brandSoft} !important`, fontWeight: 600 },
            }}
          >
            {(["All time", "Last 30 days", "Last 90 days"] as HistoryRange[]).map((item) => (
              <ToggleButton key={item} value={item}>
                {item}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>

        <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 2 }}>
          {loadStatus === "loading" ? <LoadingState label="Loading completed sessions…" /> : null}
          {loadStatus === "error" ? <Alert severity="error">{error}</Alert> : null}
          {loadStatus === "ready" && filteredAppointments.length === 0 ? (
            <EmptyState icon={<HistoryOutlined />} title="No completed sessions found" description="Completed sessions will appear here automatically." />
          ) : null}
          {filteredAppointments.length > 0 ? (
            <RowList>
              {filteredAppointments.map((appointment) => (
                <SessionHistoryRow
                  key={appointment.id}
                  appointment={appointment}
                  isClient={isClient}
                  onRate={(selected) => {
                    setRatingError(null);
                    setRatingAppointment(selected);
                  }}
                />
              ))}
            </RowList>
          ) : null}
        </Box>
      </Panel>

      <SessionRatingDialog
        key={ratingAppointment?.id ?? "rating-dialog"}
        open={Boolean(ratingAppointment)}
        appointment={ratingAppointment ? { id: ratingAppointment.id, professionalName: ratingAppointment.professional.name, completedAt: ratingAppointment.completed_at } : null}
        submitting={submittingRating}
        error={ratingError}
        onClose={() => { setRatingError(null); setRatingAppointment(null); }}
        onSubmit={submitRating}
      />
    </PageContainer>
  );
}

export function CompletedSessionsPage() {
  return (
    <AppProviders>
      <SiteFrame>
        <CompletedSessionsContent />
      </SiteFrame>
    </AppProviders>
  );
}

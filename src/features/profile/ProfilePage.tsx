"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Avatar, Box, CircularProgress, Grid, LinearProgress, Stack, Switch, Typography } from "@mui/material";
import { AppProviders, SiteFrame } from "@/src/components/AppShell";
import { KeyValue, LoadingState, PageContainer, Panel, StatusPill } from "@/src/components/ui-kit";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError } from "@/src/lib/api";
import { tokens } from "@/src/theme/appTheme";
import type { AuthUser } from "@/src/types/auth";

function formatRole(value?: string | null) {
  if (!value) return "Not provided";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value?: string | null) {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(date);
}

function formatFee(cents: number, currency: string) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function initialsFor(user: AuthUser) {
  return [user.first_name, user.last_name]
    .filter(Boolean)
    .map((name) => name.charAt(0).toUpperCase())
    .join("") || "TC";
}

function ProfileContent() {
  const router = useRouter();
  const { session, status, updateProfile } = useAuth();
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [router, status]);

  const user = session?.user;
  const professional = user?.professional_profile;
  const client = user?.client_profile;

  const profileCompletion = useMemo(() => {
    if (!user) return 0;
    const shared = [user.first_name, user.last_name, user.email, user.phone_number, user.date_of_birth, user.time_zone];
    const roleSpecific = professional
      ? [professional.headline, professional.bio, professional.location, professional.license_number, professional.languages?.length]
      : client
        ? [client.bio, client.location, client.emergency_contact_name, client.emergency_contact_phone]
        : [];
    const values = [...shared, ...roleSpecific];
    return Math.round((values.filter(Boolean).length / values.length) * 100);
  }, [client, professional, user]);

  if (status === "loading" || !user) return <LoadingState label="Loading your profile…" />;

  async function handleAvailabilityChange(checked: boolean) {
    setAvailabilitySaving(true);
    setAvailabilityError(null);
    setAvailabilityMessage(null);

    try {
      await updateProfile({ profile: { accepting_clients: checked } });
      setAvailabilityMessage(checked ? "Your profile is now open to new client requests." : "New client availability has been muted.");
    } catch (error) {
      setAvailabilityError(formatApiError(error));
    } finally {
      setAvailabilitySaving(false);
    }
  }

  const roleLabel = formatRole(user.role === "professional" ? professional?.professional_type || user.role : user.role);
  const isVerified = professional ? professional.verification_status === "verified" : user.email_verified;

  return (
    <PageContainer maxWidth={960}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar sx={{ width: 56, height: 56, fontSize: 20 }}>{initialsFor(user)}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h1" variant="h3" sx={{ overflowWrap: "anywhere" }}>
              {user.full_name}
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, flexWrap: "wrap" }}>
              <StatusPill tone="brand" label={roleLabel} />
              {isVerified ? <StatusPill tone="success" label="Verified" /> : <StatusPill tone="warning" label="Not verified" />}
            </Stack>
          </Box>
        </Stack>
        <Box sx={{ width: { xs: "100%", md: 240 }, flexShrink: 0 }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75 }}>
            <Typography variant="body2" color="text.secondary">Profile completion</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{profileCompletion}%</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={profileCompletion} />
        </Box>
      </Stack>

      {professional?.headline || client?.bio ? (
        <Typography color="text.secondary" sx={{ mt: -1.5 }}>
          {professional?.headline || client?.bio}
        </Typography>
      ) : null}

      {professional ? (
        <Panel>
          <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography variant="h5" component="h2">New client availability</Typography>
                <StatusPill tone={professional.accepting_clients ? "success" : "neutral"} label={professional.accepting_clients ? "Accepting requests" : "Paused"} />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 560 }}>
                {professional.accepting_clients
                  ? "Your profile is visible in discovery and clients can send you new requests."
                  : "Your profile is hidden from discovery and new requests are paused."}
              </Typography>
            </Box>
            {availabilitySaving ? (
              <CircularProgress size={22} aria-label="Saving availability" />
            ) : (
              <Switch
                checked={professional.accepting_clients}
                onChange={(_, checked) => void handleAvailabilityChange(checked)}
                slotProps={{ input: { "aria-label": professional.accepting_clients ? "Pause new client requests" : "Accept new client requests" } }}
              />
            )}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2, pt: 2, borderTop: `1px solid ${tokens.border}` }}>
            Pausing availability does not cancel confirmed appointments or remove your completed session history.
          </Typography>
          {availabilityError ? <Alert severity="error" sx={{ mt: 2 }}>{availabilityError}</Alert> : null}
          {availabilityMessage ? <Alert severity="success" sx={{ mt: 2 }}>{availabilityMessage}</Alert> : null}
        </Panel>
      ) : null}

      <Panel title="Account" description="Your identity and preferences.">
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Full name" value={user.full_name} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Email" value={`${user.email}${user.email_verified ? "" : " (unverified)"}`} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Phone number" value={user.phone_number} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Date of birth" value={formatDate(user.date_of_birth)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Locale and time zone" value={`${user.locale.toUpperCase()} · ${user.time_zone}`} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Account status" value={formatRole(user.status)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Member since" value={formatDate(user.created_at)} /></Grid>
        </Grid>
      </Panel>

      {professional ? (
        <Panel title="Professional profile" description="Credentials and practice details shown to clients.">
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Professional type" value={formatRole(professional.professional_type)} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="License number" value={professional.license_number} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Verification" value={formatRole(professional.verification_status)} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Practice location" value={professional.location} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Session duration" value={`${professional.session_duration_minutes} minutes`} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Experience" value={`${professional.years_experience} years`} /></Grid>
            <Grid size={{ xs: 12 }}><KeyValue label="Languages" value={professional.languages?.length ? professional.languages.join(", ") : undefined} /></Grid>
          </Grid>

          <Grid container sx={{ mt: 2.5, borderRadius: 2, border: `1px solid ${tokens.border}`, overflow: "hidden" }}>
            {[
              { label: "Virtual fee", value: formatFee(professional.virtual_fee_cents, professional.currency) },
              { label: "In-person fee", value: formatFee(professional.physical_fee_cents, professional.currency) },
              { label: "Client rating", value: professional.rating_count ? `${professional.rating_average.toFixed(1)} / 5` : "No ratings yet" },
            ].map((item, index) => (
              <Grid
                key={item.label}
                size={{ xs: 12, sm: 4 }}
                sx={{
                  p: 2,
                  bgcolor: tokens.surfaceMuted,
                  borderTop: { xs: index ? `1px solid ${tokens.border}` : 0, sm: 0 },
                  borderLeft: { sm: index ? `1px solid ${tokens.border}` : 0 },
                }}
              >
                <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                <Typography variant="h5">{item.value}</Typography>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ mt: 2.5 }}>
            <KeyValue label="Bio" value={professional.bio || "No professional bio has been added yet."} />
          </Box>
        </Panel>
      ) : null}

      {client ? (
        <Panel title="Care profile" description="Information that helps your care team support you safely.">
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Location" value={client.location} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Emergency contact" value={client.emergency_contact_name} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Emergency phone" value={client.emergency_contact_phone} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><KeyValue label="Relationship" value={client.emergency_contact_relationship} /></Grid>
            <Grid size={{ xs: 12 }}><KeyValue label="About me" value={client.bio} /></Grid>
          </Grid>
        </Panel>
      ) : null}
    </PageContainer>
  );
}

export function ProfilePage() {
  return (
    <AppProviders>
      <SiteFrame>
        <ProfileContent />
      </SiteFrame>
    </AppProviders>
  );
}

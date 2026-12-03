"use client";

import { useEffect, useState } from "react";
import {
  CheckCircleOutline,
  GroupsOutlined,
  PaymentsOutlined,
  Star,
  VerifiedUserOutlined,
} from "@mui/icons-material";
import { Alert, Avatar, Box, Button, Grid, Stack, Typography } from "@mui/material";
import { EmptyState, KeyValue, LoadingState, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
import {
  ProgressMetric,
  WorkspaceList,
  formatFee,
  formatRole,
  getTimeBasedGreetingText,
  initialsForName,
  todayLabel,
  useDashboardSummary,
} from "@/src/features/dashboard/shared";
import { adminWorkspace } from "@/src/data/platform";
import { adminApi, formatApiError } from "@/src/lib/api";
import { tokens } from "@/src/theme/appTheme";
import type { AdminProfessionalInsight, AuthUser, PendingProfessionalApplication } from "@/src/types/auth";

function PendingProfessionalsPanel({ accessToken }: { accessToken: string }) {
  const [applications, setApplications] = useState<PendingProfessionalApplication[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [actingProfileId, setActingProfileId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const records = await adminApi.listPendingProfessionals(accessToken);
        if (!active) return;
        setApplications(records);
        setStatus("ready");
      } catch (loadError) {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      }
    }

    loadApplications();

    return () => {
      active = false;
    };
  }, [accessToken]);

  async function handleApplicationAction(application: PendingProfessionalApplication, action: "approve" | "reject") {
    setActingProfileId(application.professional_profile.id);
    setError(null);

    try {
      if (action === "approve") {
        await adminApi.approveProfessional(accessToken, application.professional_profile.id);
      } else {
        await adminApi.rejectProfessional(accessToken, application.professional_profile.id);
      }

      setApplications((current) => current.filter((item) => item.professional_profile.id !== application.professional_profile.id));
      setStatus("ready");
    } catch (actionError) {
      setError(formatApiError(actionError));
    } finally {
      setActingProfileId(null);
    }
  }

  return (
    <Panel
      title="Approval queue"
      description="Verify first-time clinician registrations before they can use the workspace."
      action={status === "ready" && applications.length > 0 ? <StatusPill tone="warning" label={`${applications.length} pending`} /> : undefined}
    >
      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {status === "loading" ? <LoadingState label="Loading pending clinicians…" /> : null}
      {status === "ready" && applications.length === 0 ? (
        <EmptyState compact icon={<CheckCircleOutline />} title="All caught up" description="No clinicians are waiting for approval." />
      ) : null}

      {applications.length > 0 ? (
        <RowList>
          {applications.map((application) => {
            const profile = application.professional_profile;
            const applicant = application.user;
            const acting = actingProfileId === profile.id;

            return (
              <Stack key={profile.id} spacing={2}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <Avatar sx={{ width: 36, height: 36, fontSize: 13 }}>{initialsForName(applicant.full_name)}</Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{applicant.full_name}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
                      {applicant.email} · {formatRole(profile.professional_type)}
                    </Typography>
                  </Box>
                  <StatusPill tone="warning" label={formatRole(profile.verification_status)} />
                </Stack>

                <Grid container spacing={2} sx={{ pl: { sm: 6 } }}>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <KeyValue label="License" value={profile.license_number} />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <KeyValue label="Location" value={profile.location} />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <KeyValue label="Languages" value={profile.languages?.join(", ")} />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <KeyValue label="Experience" value={`${profile.years_experience} years`} />
                  </Grid>
                </Grid>

                <Stack direction="row" spacing={1} sx={{ pl: { sm: 6 } }}>
                  <Button size="small" variant="contained" disabled={acting} onClick={() => handleApplicationAction(application, "approve")}>
                    {acting ? "Saving…" : "Approve"}
                  </Button>
                  <Button size="small" variant="outlined" color="error" disabled={acting} onClick={() => handleApplicationAction(application, "reject")}>
                    Reject
                  </Button>
                </Stack>
              </Stack>
            );
          })}
        </RowList>
      ) : null}
    </Panel>
  );
}

function DoctorPerformancePanel({ accessToken }: { accessToken: string }) {
  const [doctors, setDoctors] = useState<AdminProfessionalInsight[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setStatus("loading");
      setError(null);

      try {
        const profiles = await adminApi.listProfessionalInsights(accessToken);
        if (!active) return;
        setDoctors(profiles);
        setStatus("ready");
      } catch (loadError) {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      }
    }

    loadDoctors();

    return () => {
      active = false;
    };
  }, [accessToken]);

  const headerCellSx = { fontSize: 12, fontWeight: 500, color: "text.secondary", py: 1.25, px: 2, textAlign: "left" as const, whiteSpace: "nowrap" as const };
  const cellSx = { fontSize: 14, py: 1.5, px: 2, borderTop: `1px solid ${tokens.border}`, whiteSpace: "nowrap" as const };

  return (
    <Panel title="Clinician performance" description="Ratings, completed care, and clients supported by verified clinicians." padded={false}>
      <Box sx={{ px: 2.5, pb: status === "ready" && doctors.length > 0 ? 0 : 2.25, pt: 1 }}>
        {status === "loading" ? <LoadingState label="Loading clinician performance…" /> : null}
        {status === "error" ? <Alert severity="error">{error}</Alert> : null}
        {status === "ready" && doctors.length === 0 ? <EmptyState compact title="No performance data yet" description="Verified clinicians will appear here once they complete sessions." /> : null}
      </Box>

      {doctors.length > 0 ? (
        <Box sx={{ overflowX: "auto", mt: 1 }}>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
            <Box component="thead" sx={{ bgcolor: tokens.surfaceMuted }}>
              <Box component="tr">
                <Box component="th" sx={headerCellSx}>Clinician</Box>
                <Box component="th" sx={headerCellSx}>Specialty</Box>
                <Box component="th" sx={{ ...headerCellSx, textAlign: "right" }}>Clients</Box>
                <Box component="th" sx={{ ...headerCellSx, textAlign: "right" }}>Sessions</Box>
                <Box component="th" sx={{ ...headerCellSx, textAlign: "right" }}>Rating</Box>
                <Box component="th" sx={headerCellSx}>Status</Box>
              </Box>
            </Box>
            <Box component="tbody">
              {doctors.map(({ professional_profile: doctor, clients_served_count: clientsServed, completed_sessions_count: completedSessions }) => (
                <Box component="tr" key={doctor.id}>
                  <Box component="td" sx={cellSx}>
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                      <Avatar sx={{ width: 30, height: 30, fontSize: 12 }}>{initialsForName(doctor.name)}</Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{doctor.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{doctor.location || "Online"}</Typography>
                      </Box>
                    </Stack>
                  </Box>
                  <Box component="td" sx={{ ...cellSx, color: "text.secondary" }}>
                    {doctor.specialties?.[0]?.name ?? formatRole(doctor.professional_type)}
                  </Box>
                  <Box component="td" sx={{ ...cellSx, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{clientsServed}</Box>
                  <Box component="td" sx={{ ...cellSx, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{completedSessions}</Box>
                  <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", justifyContent: "flex-end" }}>
                      <Star sx={{ fontSize: 15, color: "#F5A524" }} />
                      <span>{doctor.rating_count > 0 ? doctor.rating_average.toFixed(1) : "—"}</span>
                      <Typography variant="caption" color="text.secondary">({doctor.rating_count})</Typography>
                    </Stack>
                  </Box>
                  <Box component="td" sx={cellSx}>
                    <StatusPill tone={doctor.accepting_clients ? "success" : "neutral"} label={doctor.accepting_clients ? "Available" : "Offline"} />
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      ) : null}
    </Panel>
  );
}

export function AdminDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const totalUsers = dashboardSummary?.users ?? 0;
  const activeUsers = dashboardSummary?.active_users ?? 0;
  const totalAppointments = dashboardSummary?.appointments ?? 0;
  const completedAppointments = dashboardSummary?.completed_appointments ?? 0;
  const accountHealthRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const appointmentCompletionRate = dashboardSummary?.completion_rate
    ?? (totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0);
  const paymentVolume = dashboardSummary?.payment_volume_cents ?? 0;
  const platformRevenue = dashboardSummary?.platform_revenue_cents ?? 0;
  const platformFeeRate = paymentVolume > 0 ? Math.round((platformRevenue / paymentVolume) * 100) : 0;

  return (
    <PageContainer>
      <PageHeader
        eyebrow={todayLabel()}
        title={`${getTimeBasedGreetingText(user)}, ${user.first_name || user.full_name}`}
        description="Monitor clinician verification, user safety, and platform operations."
        actions={<StatusPill tone="brand" label={user.role === "super_admin" ? "Super admin" : "Admin"} />}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<GroupsOutlined />} label="Platform users" value={totalUsers.toLocaleString()} hint="Accounts across all roles" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard
            icon={<VerifiedUserOutlined />}
            label="Verification queue"
            value={dashboardSummary?.professionals_pending_verification ?? 0}
            hint="Profiles awaiting review"
          />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<CheckCircleOutline />} label="Completed care" value={completedAppointments.toLocaleString()} hint="Appointments completed" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<PaymentsOutlined />} label="Platform revenue" value={formatFee(platformRevenue)} hint="Fees from completed payments" />
        </Grid>
      </Grid>

      <Panel title="Platform health" description="Adoption, account health, care delivery, and revenue.">
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="Active accounts"
              value={`${accountHealthRate}%`}
              helper={`${activeUsers.toLocaleString()} of ${totalUsers.toLocaleString()} accounts active.`}
              progress={accountHealthRate}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="New in 30 days"
              value={(dashboardSummary?.new_users_last_30_days ?? 0).toString()}
              helper="Accounts created in the last 30 days."
              progress={Math.min((dashboardSummary?.new_users_last_30_days ?? 0) * 4, 100)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="Care completion"
              value={`${appointmentCompletionRate}%`}
              helper={`${completedAppointments.toLocaleString()} of ${totalAppointments.toLocaleString()} appointments.`}
              progress={appointmentCompletionRate}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="Revenue yield"
              value={`${platformFeeRate}%`}
              helper={`${formatFee(platformRevenue)} from ${formatFee(paymentVolume)} volume.`}
              progress={platformFeeRate}
            />
          </Grid>
        </Grid>
      </Panel>

      <Grid id="admin-work" container spacing={2} sx={{ scrollMarginTop: 88 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <PendingProfessionalsPanel accessToken={accessToken} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2}>
            <Panel title="Safety controls" description="Review accounts, keep emergency resources current, and publish trusted content.">
              <Stack spacing={1}>
                <Button fullWidth variant="outlined">Review users</Button>
                <Button fullWidth variant="outlined">Update emergency resources</Button>
              </Stack>
            </Panel>
            <WorkspaceList title="Admin tasks" description="Verification and moderation work." items={adminWorkspace} />
          </Stack>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <DoctorPerformancePanel accessToken={accessToken} />
        </Grid>
      </Grid>
    </PageContainer>
  );
}

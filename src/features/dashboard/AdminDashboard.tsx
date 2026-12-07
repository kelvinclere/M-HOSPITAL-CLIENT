"use client";

import { useEffect, useState } from "react";
import { Banknote, CircleCheck, ShieldCheck, Star, UsersRound } from "lucide-react";
import { EmptyState, KeyValue, LoadingState, Notice, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/src/components/ui/table";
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
      {error ? <Notice severity="error" className="mb-4">{error}</Notice> : null}
      {status === "loading" ? <LoadingState label="Loading pending clinicians…" /> : null}
      {status === "ready" && applications.length === 0 ? (
        <EmptyState compact icon={<CircleCheck />} title="All caught up" description="No clinicians are waiting for approval." />
      ) : null}

      {applications.length > 0 ? (
        <RowList>
          {applications.map((application) => {
            const profile = application.professional_profile;
            const applicant = application.user;
            const acting = actingProfileId === profile.id;

            return (
              <div key={profile.id} className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initialsForName(applicant.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{applicant.full_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {applicant.email} · {formatRole(profile.professional_type)}
                    </p>
                  </div>
                  <StatusPill tone="warning" label={formatRole(profile.verification_status)} />
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:pl-12">
                  <KeyValue label="License" value={profile.license_number} />
                  <KeyValue label="Location" value={profile.location} />
                  <KeyValue label="Languages" value={profile.languages?.join(", ")} />
                  <KeyValue label="Experience" value={`${profile.years_experience} years`} />
                </div>

                <div className="flex gap-2 sm:pl-12">
                  <Button size="sm" disabled={acting} onClick={() => handleApplicationAction(application, "approve")}>
                    {acting ? "Saving…" : "Approve"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-destructive hover:bg-danger-soft hover:text-destructive"
                    disabled={acting}
                    onClick={() => handleApplicationAction(application, "reject")}
                  >
                    Reject
                  </Button>
                </div>
              </div>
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

  return (
    <Panel title="Clinician performance" description="Ratings, completed care, and clients supported by verified clinicians." padded={false}>
      {status === "ready" && doctors.length > 0 ? null : (
        <div className="px-5 pt-2 pb-[18px]">
          {status === "loading" ? <LoadingState label="Loading clinician performance…" /> : null}
          {status === "error" ? <Notice severity="error">{error}</Notice> : null}
          {status === "ready" && doctors.length === 0 ? (
            <EmptyState compact title="No performance data yet" description="Verified clinicians will appear here once they complete sessions." />
          ) : null}
        </div>
      )}

      {doctors.length > 0 ? (
        <div className="mt-4 border-t">
          <Table className="min-w-[680px]">
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-5 text-xs text-muted-foreground">Clinician</TableHead>
                <TableHead className="text-xs text-muted-foreground">Specialty</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Clients</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Sessions</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Rating</TableHead>
                <TableHead className="px-5 text-xs text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map(({ professional_profile: doctor, clients_served_count: clientsServed, completed_sessions_count: completedSessions }) => (
                <TableRow key={doctor.id}>
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-[30px]">
                        <AvatarFallback className="bg-accent text-[11px] font-semibold text-accent-foreground">{initialsForName(doctor.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{doctor.name}</p>
                        <p className="text-xs text-muted-foreground">{doctor.location || "Online"}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{doctor.specialties?.[0]?.name ?? formatRole(doctor.professional_type)}</TableCell>
                  <TableCell className="text-right tabular-nums">{clientsServed}</TableCell>
                  <TableCell className="text-right tabular-nums">{completedSessions}</TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      {doctor.rating_count > 0 ? doctor.rating_average.toFixed(1) : "—"}
                      <span className="text-xs text-muted-foreground">({doctor.rating_count})</span>
                    </span>
                  </TableCell>
                  <TableCell className="px-5">
                    <StatusPill tone={doctor.accepting_clients ? "success" : "neutral"} label={doctor.accepting_clients ? "Available" : "Offline"} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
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

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<UsersRound />} label="Platform users" value={totalUsers.toLocaleString()} hint="Accounts across all roles" />
        <StatCard
          icon={<ShieldCheck />}
          label="Verification queue"
          value={dashboardSummary?.professionals_pending_verification ?? 0}
          hint="Profiles awaiting review"
        />
        <StatCard icon={<CircleCheck />} label="Completed care" value={completedAppointments.toLocaleString()} hint="Appointments completed" />
        <StatCard icon={<Banknote />} label="Platform revenue" value={formatFee(platformRevenue)} hint="Fees from completed payments" />
      </div>

      <Panel title="Platform health" description="Adoption, account health, care delivery, and revenue.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <ProgressMetric
            label="Active accounts"
            value={`${accountHealthRate}%`}
            helper={`${activeUsers.toLocaleString()} of ${totalUsers.toLocaleString()} accounts active.`}
            progress={accountHealthRate}
          />
          <ProgressMetric
            label="New in 30 days"
            value={(dashboardSummary?.new_users_last_30_days ?? 0).toString()}
            helper="Accounts created in the last 30 days."
            progress={Math.min((dashboardSummary?.new_users_last_30_days ?? 0) * 4, 100)}
          />
          <ProgressMetric
            label="Care completion"
            value={`${appointmentCompletionRate}%`}
            helper={`${completedAppointments.toLocaleString()} of ${totalAppointments.toLocaleString()} appointments.`}
            progress={appointmentCompletionRate}
          />
          <ProgressMetric
            label="Revenue yield"
            value={`${platformFeeRate}%`}
            helper={`${formatFee(platformRevenue)} from ${formatFee(paymentVolume)} volume.`}
            progress={platformFeeRate}
          />
        </div>
      </Panel>

      <div id="admin-work" className="grid scroll-mt-24 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PendingProfessionalsPanel accessToken={accessToken} />
        </div>
        <div className="flex flex-col gap-4">
          <Panel title="Safety controls" description="Review accounts, keep emergency resources current, and publish trusted content.">
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="w-full">Review users</Button>
              <Button variant="outline" className="w-full">Update emergency resources</Button>
            </div>
          </Panel>
          <WorkspaceList title="Admin tasks" description="Verification and moderation work." items={adminWorkspace} />
        </div>
        <div className="lg:col-span-3">
          <DoctorPerformancePanel accessToken={accessToken} />
        </div>
      </div>
    </PageContainer>
  );
}

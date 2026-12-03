"use client";

import { CheckCircleOutline, GroupsOutlined, ManageAccountsOutlined, WorkspacesOutlined } from "@mui/icons-material";
import { Box, Grid, Stack, Typography } from "@mui/material";
import { EmptyState, PageContainer, PageHeader, Panel, RowList, StatCard, StatusPill } from "@/src/components/ui-kit";
import {
  ProgressMetric,
  WorkspaceList,
  formatRole,
  getTimeBasedGreetingText,
  statusTone,
  todayLabel,
  useDashboardSummary,
} from "@/src/features/dashboard/shared";
import { appointments } from "@/src/data/platform";
import type { AuthUser } from "@/src/types/auth";
import type { WorkspaceItem } from "@/src/types/platform";

function TeamActivityPanel() {
  return (
    <Panel title="Team appointment activity" description="Care activity across your organization, without private clinical notes." sx={{ height: "100%" }}>
      {appointments.length === 0 ? (
        <EmptyState compact title="No appointments to show" />
      ) : (
        <RowList>
          {appointments.map((appointment) => (
            <Stack key={appointment.id} direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{appointment.patient}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {appointment.professional} · {appointment.mode} · {appointment.time}
                </Typography>
              </Box>
              <StatusPill tone={statusTone(appointment.status)} label={appointment.status} />
            </Stack>
          ))}
        </RowList>
      )}
    </Panel>
  );
}

export function OrganizationDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const organizationCount = dashboardSummary?.organizations?.length ?? 0;
  const memberCount = dashboardSummary?.total_members ?? 0;
  const managerCount = dashboardSummary?.total_managers ?? 0;
  const activeOrganizationCount = dashboardSummary?.organizations?.filter((organization) => organization.status === "active").length ?? 0;
  const managerCoverage = memberCount > 0 ? Math.round((managerCount / memberCount) * 100) : 0;
  const organizationItems: WorkspaceItem[] = dashboardSummary?.organizations?.length
    ? dashboardSummary.organizations.map((organization) => ({
        title: organization.name,
        description: `${organization.members} members · ${organization.managers} workspace managers`,
        meta: formatRole(organization.status),
      }))
    : [
        { title: "Organization setup", description: "Create a workspace and invite your first team members.", meta: "Get started" },
      ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow={todayLabel()}
        title={`${getTimeBasedGreetingText(user)}, ${user.first_name || user.full_name}`}
        description="Coordinate members, care access, and workplace wellness from one secure workspace."
        actions={<StatusPill tone={user.status === "active" ? "success" : "neutral"} label={formatRole(user.status)} />}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<WorkspacesOutlined />} label="Workspaces" value={organizationCount} hint="Organizations you manage" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<CheckCircleOutline />} label="Active workspaces" value={activeOrganizationCount} hint="In good standing" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<GroupsOutlined />} label="Team members" value={memberCount} hint="People with access" />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard icon={<ManageAccountsOutlined />} label="Managers" value={managerCount} hint="Can coordinate access" />
        </Grid>
      </Grid>

      <Panel title="Workspace overview" description="A privacy-safe summary of access and administration.">
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="Workspace health"
              value={organizationCount > 0 ? `${activeOrganizationCount}/${organizationCount}` : "Not set"}
              helper="Active organizations in your account."
              progress={organizationCount > 0 ? Math.round((activeOrganizationCount / organizationCount) * 100) : 0}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric label="Member access" value={memberCount.toString()} helper="People connected to your workspaces." progress={Math.min(memberCount * 5, 100)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric label="Manager coverage" value={`${managerCoverage}%`} helper="Share of access held by managers." progress={managerCoverage} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <ProgressMetric
              label="Account security"
              value={user.email_verified ? "Verified" : "Pending"}
              helper="Administrator identity status."
              progress={user.email_verified ? 100 : 35}
            />
          </Grid>
        </Grid>
      </Panel>

      <Grid id="organization-work" container spacing={2} sx={{ scrollMarginTop: 88 }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <WorkspaceList title="Organizations" description="Invite or remove staff members and assign roles." items={organizationItems} />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <TeamActivityPanel />
        </Grid>
      </Grid>
    </PageContainer>
  );
}

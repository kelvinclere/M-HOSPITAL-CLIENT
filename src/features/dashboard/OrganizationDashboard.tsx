"use client";

import { Building2, CircleCheck, UserCog, UsersRound } from "lucide-react";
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
    <Panel title="Team appointment activity" description="Care activity across your organization, without private clinical notes.">
      {appointments.length === 0 ? (
        <EmptyState compact title="No appointments to show" />
      ) : (
        <RowList>
          {appointments.map((appointment) => (
            <div key={appointment.id} className="flex items-start justify-between gap-4">
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{appointment.patient}</p>
                <p className="text-muted-foreground">
                  {appointment.professional} · {appointment.mode} · {appointment.time}
                </p>
              </div>
              <StatusPill tone={statusTone(appointment.status)} label={appointment.status} />
            </div>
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

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<Building2 />} label="Workspaces" value={organizationCount} hint="Organizations you manage" />
        <StatCard icon={<CircleCheck />} label="Active workspaces" value={activeOrganizationCount} hint="In good standing" />
        <StatCard icon={<UsersRound />} label="Team members" value={memberCount} hint="People with access" />
        <StatCard icon={<UserCog />} label="Managers" value={managerCount} hint="Can coordinate access" />
      </div>

      <Panel title="Workspace overview" description="A privacy-safe summary of access and administration.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <ProgressMetric
            label="Workspace health"
            value={organizationCount > 0 ? `${activeOrganizationCount}/${organizationCount}` : "Not set"}
            helper="Active organizations in your account."
            progress={organizationCount > 0 ? Math.round((activeOrganizationCount / organizationCount) * 100) : 0}
          />
          <ProgressMetric label="Member access" value={memberCount.toString()} helper="People connected to your workspaces." progress={Math.min(memberCount * 5, 100)} />
          <ProgressMetric label="Manager coverage" value={`${managerCoverage}%`} helper="Share of access held by managers." progress={managerCoverage} />
          <ProgressMetric
            label="Account security"
            value={user.email_verified ? "Verified" : "Pending"}
            helper="Administrator identity status."
            progress={user.email_verified ? 100 : 35}
          />
        </div>
      </Panel>

      <div id="organization-work" className="grid scroll-mt-24 gap-4 lg:grid-cols-2">
        <WorkspaceList title="Organizations" description="Invite or remove staff members and assign roles." items={organizationItems} />
        <TeamActivityPanel />
      </div>
    </PageContainer>
  );
}

"use client";

import { AppProviders, SiteFrame } from "@/src/components/AppShell";
import { useAuth } from "@/src/features/auth/AuthContext";
import { AdminDashboard } from "@/src/features/dashboard/AdminDashboard";
import { ClientDashboard } from "@/src/features/dashboard/ClientDashboard";
import { DoctorApprovalPending, DoctorDashboard } from "@/src/features/dashboard/DoctorDashboard";
import { OrganizationDashboard } from "@/src/features/dashboard/OrganizationDashboard";
import { isApprovedProfessional } from "@/src/features/dashboard/shared";
import { LandingPage } from "@/src/features/home/LandingPage";

function HomePageContent() {
  const { session, dashboardRole, updateProfile } = useAuth();

  if (!session || !dashboardRole) return <LandingPage />;

  const user = session.user;
  const accessToken = session.tokens.access_token;

  if (dashboardRole === "client") return <ClientDashboard user={user} accessToken={accessToken} />;
  if (dashboardRole === "professional") {
    if (!isApprovedProfessional(user)) {
      return <DoctorApprovalPending user={user} accessToken={accessToken} onUpdateProfile={updateProfile} />;
    }
    return <DoctorDashboard user={user} accessToken={accessToken} />;
  }
  if (dashboardRole === "organization") return <OrganizationDashboard user={user} accessToken={accessToken} />;
  return <AdminDashboard user={user} accessToken={accessToken} />;
}

export function HomePage() {
  return (
    <AppProviders>
      <SiteFrame>
        <HomePageContent />
      </SiteFrame>
    </AppProviders>
  );
}

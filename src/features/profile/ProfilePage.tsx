"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteFrame } from "@/src/components/AppShell";
import { KeyValue, LoadingState, Notice, PageContainer, Panel, StatusPill } from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Progress } from "@/src/components/ui/progress";
import { Spinner } from "@/src/components/ui/spinner";
import { Switch } from "@/src/components/ui/switch";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError } from "@/src/lib/api";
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
    <PageContainer className="max-w-[960px]">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="bg-accent text-lg font-semibold text-accent-foreground">{initialsFor(user)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold break-words md:text-[28px] md:leading-9">{user.full_name}</h1>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusPill tone="brand" label={roleLabel} />
              {isVerified ? <StatusPill tone="success" label="Verified" /> : <StatusPill tone="warning" label="Not verified" />}
            </div>
          </div>
        </div>
        <div className="w-full shrink-0 md:w-60">
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Profile completion</span>
            <span className="font-semibold">{profileCompletion}%</span>
          </div>
          <Progress value={profileCompletion} className="h-1.5 bg-slate-100" />
        </div>
      </div>

      {professional?.headline || client?.bio ? <p className="-mt-3 text-muted-foreground">{professional?.headline || client?.bio}</p> : null}

      {professional ? (
        <Panel>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">New client availability</h2>
                <StatusPill tone={professional.accepting_clients ? "success" : "neutral"} label={professional.accepting_clients ? "Accepting requests" : "Paused"} />
              </div>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                {professional.accepting_clients
                  ? "Your profile is visible in discovery and clients can send you new requests."
                  : "Your profile is hidden from discovery and new requests are paused."}
              </p>
            </div>
            {availabilitySaving ? (
              <Spinner className="size-5 text-primary" aria-label="Saving availability" />
            ) : (
              <Switch
                checked={professional.accepting_clients}
                onCheckedChange={(checked) => void handleAvailabilityChange(checked)}
                aria-label={professional.accepting_clients ? "Pause new client requests" : "Accept new client requests"}
              />
            )}
          </div>
          <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
            Pausing availability does not cancel confirmed appointments or remove your completed session history.
          </p>
          {availabilityError ? <Notice severity="error" className="mt-4">{availabilityError}</Notice> : null}
          {availabilityMessage ? <Notice severity="success" className="mt-4">{availabilityMessage}</Notice> : null}
        </Panel>
      ) : null}

      <Panel title="Account" description="Your identity and preferences.">
        <div className="grid gap-5 sm:grid-cols-2">
          <KeyValue label="Full name" value={user.full_name} />
          <KeyValue label="Email" value={`${user.email}${user.email_verified ? "" : " (unverified)"}`} />
          <KeyValue label="Phone number" value={user.phone_number} />
          <KeyValue label="Date of birth" value={formatDate(user.date_of_birth)} />
          <KeyValue label="Locale and time zone" value={`${user.locale.toUpperCase()} · ${user.time_zone}`} />
          <KeyValue label="Account status" value={formatRole(user.status)} />
          <KeyValue label="Member since" value={formatDate(user.created_at)} />
        </div>
      </Panel>

      {professional ? (
        <Panel title="Professional profile" description="Credentials and practice details shown to clients.">
          <div className="grid gap-5 sm:grid-cols-2">
            <KeyValue label="Professional type" value={formatRole(professional.professional_type)} />
            <KeyValue label="License number" value={professional.license_number} />
            <KeyValue label="Verification" value={formatRole(professional.verification_status)} />
            <KeyValue label="Practice location" value={professional.location} />
            <KeyValue label="Session duration" value={`${professional.session_duration_minutes} minutes`} />
            <KeyValue label="Experience" value={`${professional.years_experience} years`} />
            <div className="sm:col-span-2">
              <KeyValue label="Languages" value={professional.languages?.length ? professional.languages.join(", ") : undefined} />
            </div>
          </div>

          <div className="mt-5 grid divide-y overflow-hidden rounded-lg border bg-muted sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { label: "Virtual fee", value: formatFee(professional.virtual_fee_cents, professional.currency) },
              { label: "In-person fee", value: formatFee(professional.physical_fee_cents, professional.currency) },
              { label: "Client rating", value: professional.rating_count ? `${professional.rating_average.toFixed(1)} / 5` : "No ratings yet" },
            ].map((item) => (
              <div key={item.label} className="p-4">
                <div className="text-xs text-muted-foreground">{item.label}</div>
                <div className="text-base font-semibold">{item.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <KeyValue label="Bio" value={professional.bio || "No professional bio has been added yet."} />
          </div>
        </Panel>
      ) : null}

      {client ? (
        <Panel title="Care profile" description="Information that helps your care team support you safely.">
          <div className="grid gap-5 sm:grid-cols-2">
            <KeyValue label="Location" value={client.location} />
            <KeyValue label="Emergency contact" value={client.emergency_contact_name} />
            <KeyValue label="Emergency phone" value={client.emergency_contact_phone} />
            <KeyValue label="Relationship" value={client.emergency_contact_relationship} />
            <div className="sm:col-span-2">
              <KeyValue label="About me" value={client.bio} />
            </div>
          </div>
        </Panel>
      ) : null}
    </PageContainer>
  );
}

export function ProfilePage() {
  return (
      <SiteFrame>
        <ProfileContent />
      </SiteFrame>
  );
}

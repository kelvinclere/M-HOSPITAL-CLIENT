"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BriefcaseMedical,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Globe2,
  HeartHandshake,
  Languages,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  UserRound,
  UsersRound,
  WalletCards,
} from "lucide-react";

import { BrandLogo } from "@/src/components/BrandLogo";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Separator } from "@/src/components/ui/separator";
import { Switch } from "@/src/components/ui/switch";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError } from "@/src/lib/api";
import { cn } from "@/src/lib/utils";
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

function DetailItem({ icon, label, value, className }: { icon: ReactNode; label: string; value?: ReactNode; className?: string }) {
  return (
    <div className={cn("group flex min-w-0 gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-teal-200 hover:bg-teal-50/50", className)}>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm ring-1 ring-slate-200/70">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
        <div className="mt-1 break-words text-sm font-semibold leading-6 text-slate-900">{value || "Not provided"}</div>
      </div>
    </div>
  );
}

function SignalCard({ icon, label, value, tone = "teal" }: { icon: ReactNode; label: string; value: string; tone?: "teal" | "amber" | "blue" }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
      <div className={cn("flex size-10 items-center justify-center rounded-lg ring-1", tones[tone])}>{icon}</div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="truncate text-sm font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function ProfileLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f7f6]">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-xl shadow-teal-900/15">
          <LoaderCircle className="size-7 animate-spin" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Preparing your profile</p>
          <p className="mt-1 text-sm text-slate-500">Loading your secure account details…</p>
        </div>
      </div>
    </div>
  );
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

  if (status === "loading" || !user) return <ProfileLoading />;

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
    <div className="min-h-screen bg-[#f3f7f6] text-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="M-Hospital dashboard" className="flex items-center rounded-lg bg-white px-2 py-1 ring-1 ring-slate-200/80">
            <BrandLogo width={142} priority />
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="hidden sm:inline-flex">
              <ShieldCheck className="size-3.5" /> Secure profile
            </Badge>
            <Button variant="outline" onClick={() => router.push("/")}>
              <ArrowLeft className="size-4" />
              Back to dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#0d4f4b] px-6 pb-8 pt-7 text-white shadow-2xl shadow-teal-950/15 sm:px-9 sm:pb-9 lg:px-12 lg:py-11">
          <div className="absolute -right-28 -top-40 size-96 rounded-full border-[54px] border-white/[0.045]" />
          <div className="absolute -bottom-44 right-40 size-80 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="absolute inset-y-0 right-[28%] w-px rotate-[22deg] bg-gradient-to-b from-transparent via-white/10 to-transparent" />

          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative">
                <div className="flex size-24 items-center justify-center rounded-3xl border border-white/25 bg-white/15 text-3xl font-black tracking-tight shadow-xl backdrop-blur-md sm:size-28 sm:text-4xl">
                  {initialsFor(user)}
                </div>
                <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border-4 border-[#0d4f4b] bg-amber-400 text-teal-950">
                  <Check className="size-4 stroke-[3]" />
                </span>
              </div>
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge className="border-white/15 bg-white/10 text-white">{roleLabel}</Badge>
                  {isVerified ? (
                    <Badge className="border-emerald-300/20 bg-emerald-300/15 text-emerald-100">
                      <BadgeCheck className="size-3.5" /> Verified
                    </Badge>
                  ) : null}
                </div>
                <h1 className="text-3xl font-black tracking-[-0.035em] sm:text-4xl lg:text-[2.75rem]">{user.full_name}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-teal-50/75 sm:text-base">
                  {professional?.headline || client?.bio || "Your secure M-Hospital profile and care identity."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:min-w-[520px]">
              <SignalCard icon={<Sparkles className="size-5" />} label="Profile strength" value={`${profileCompletion}%`} />
              <SignalCard icon={<CalendarDays className="size-5" />} label="Member since" value={formatDate(user.created_at)} tone="blue" />
              <SignalCard icon={<ShieldCheck className="size-5" />} label="Account" value={formatRole(user.status)} tone="amber" />
              <SignalCard
                icon={professional ? <UsersRound className="size-5" /> : <HeartHandshake className="size-5" />}
                label={professional ? "New clients" : "Care profile"}
                value={professional ? (professional.accepting_clients ? "Open" : "Muted") : "Active"}
              />
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="space-y-6">
            <Card className="overflow-hidden border-slate-200/80 bg-white shadow-lg shadow-slate-900/[0.04]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="size-4 text-amber-500" /> Profile readiness
                </CardTitle>
                <CardDescription>A complete profile builds confidence and supports better care.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between">
                  <span className="text-4xl font-black tracking-tight text-slate-950">{profileCompletion}%</span>
                  <span className="text-xs font-semibold text-slate-500">Complete</span>
                </div>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-teal-700 via-teal-500 to-amber-400 transition-all" style={{ width: `${profileCompletion}%` }} />
                </div>
                <Separator className="my-5" />
                <div className="space-y-3 text-sm">
                  {["Identity details", "Contact information", professional ? "Professional credentials" : "Care information"].map((item) => (
                    <div key={item} className="flex items-center gap-2.5 text-slate-600">
                      <span className="flex size-5 items-center justify-center rounded-full bg-teal-50 text-teal-700"><Check className="size-3" /></span>
                      {item}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-gradient-to-br from-amber-400 to-orange-400 text-slate-950 shadow-lg shadow-amber-900/10">
              <CardContent className="pt-0">
                <div className="flex size-11 items-center justify-center rounded-xl bg-white/45"><ShieldCheck className="size-5" /></div>
                <h2 className="mt-5 text-lg font-black">Private by design</h2>
                <p className="mt-2 text-sm leading-6 text-slate-800/80">Your account and care information stay protected inside your secure workspace.</p>
              </CardContent>
            </Card>
          </aside>

          <div className="space-y-6">
            {professional ? (
              <Card className={cn("overflow-hidden border shadow-lg shadow-slate-900/[0.04]", professional.accepting_clients ? "border-teal-200" : "border-slate-200")}>
                <div className={cn("h-1.5 w-full", professional.accepting_clients ? "bg-gradient-to-r from-teal-700 to-emerald-400" : "bg-gradient-to-r from-slate-500 to-slate-300")} />
                <CardContent className="pt-0">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-4">
                      <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", professional.accepting_clients ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-500")}>
                        <UsersRound className="size-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-black text-slate-950">New client availability</h2>
                          <Badge variant={professional.accepting_clients ? "success" : "muted"}>
                            {professional.accepting_clients ? "Accepting requests" : "Availability muted"}
                          </Badge>
                        </div>
                        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
                          {professional.accepting_clients
                            ? "Your profile is visible in discovery and clients can send you new service requests."
                            : "Your profile is hidden from client discovery and new service requests are paused."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 sm:min-w-44">
                      <span className="text-sm font-bold text-slate-700">{professional.accepting_clients ? "Live" : "Muted"}</span>
                      {availabilitySaving ? (
                        <LoaderCircle className="size-6 animate-spin text-teal-700" aria-label="Saving availability" />
                      ) : (
                        <Switch
                          checked={professional.accepting_clients}
                          onCheckedChange={handleAvailabilityChange}
                          aria-label={professional.accepting_clients ? "Mute new client availability" : "Unmute new client availability"}
                        />
                      )}
                    </div>
                  </div>
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs leading-5 text-slate-500">
                    Muting availability does not cancel confirmed appointments or remove your completed session history.
                  </div>
                  {availabilityError ? <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{availabilityError}</div> : null}
                  {availabilityMessage ? <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{availabilityMessage}</div> : null}
                </CardContent>
              </Card>
            ) : null}

            <Card className="border-slate-200/80 shadow-lg shadow-slate-900/[0.04]">
              <CardHeader className="sm:flex sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl"><UserRound className="size-5 text-teal-700" /> Account information</CardTitle>
                  <CardDescription className="mt-2">Your identity and account preferences across M-Hospital.</CardDescription>
                </div>
                <Badge variant="outline" className="mt-3 sm:mt-0"><CheckCircle2 className="size-3.5 text-teal-700" /> Email {user.email_verified ? "verified" : "pending"}</Badge>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailItem icon={<UserRound className="size-5" />} label="Full name" value={user.full_name} />
                  <DetailItem icon={<Mail className="size-5" />} label="Email address" value={user.email} />
                  <DetailItem icon={<Phone className="size-5" />} label="Phone number" value={user.phone_number} />
                  <DetailItem icon={<CalendarDays className="size-5" />} label="Date of birth" value={formatDate(user.date_of_birth)} />
                  <DetailItem icon={<Globe2 className="size-5" />} label="Locale & time zone" value={`${user.locale.toUpperCase()} · ${user.time_zone}`} />
                  <DetailItem icon={<ShieldCheck className="size-5" />} label="Account status" value={formatRole(user.status)} />
                </div>
              </CardContent>
            </Card>

            {professional ? (
              <Card className="border-slate-200/80 shadow-lg shadow-slate-900/[0.04]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl"><Stethoscope className="size-5 text-teal-700" /> Professional profile</CardTitle>
                  <CardDescription>Your public credentials, practice details, and client-facing information.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DetailItem icon={<BriefcaseMedical className="size-5" />} label="Professional type" value={formatRole(professional.professional_type)} />
                    <DetailItem icon={<Award className="size-5" />} label="License number" value={professional.license_number} />
                    <DetailItem icon={<BadgeCheck className="size-5" />} label="Verification" value={formatRole(professional.verification_status)} />
                    <DetailItem icon={<MapPin className="size-5" />} label="Practice location" value={professional.location} />
                    <DetailItem icon={<Clock3 className="size-5" />} label="Session duration" value={`${professional.session_duration_minutes} minutes`} />
                    <DetailItem icon={<CalendarDays className="size-5" />} label="Experience" value={`${professional.years_experience} years`} />
                    <DetailItem icon={<Languages className="size-5" />} label="Languages" value={professional.languages?.length ? professional.languages.join(", ") : undefined} className="sm:col-span-2" />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[#0d4f4b] p-5 text-white">
                      <WalletCards className="size-5 text-teal-200" />
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-teal-100/70">Virtual fee</p>
                      <p className="mt-1 text-xl font-black">{formatFee(professional.virtual_fee_cents, professional.currency)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-5 text-white">
                      <MapPin className="size-5 text-slate-300" />
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Physical fee</p>
                      <p className="mt-1 text-xl font-black">{formatFee(professional.physical_fee_cents, professional.currency)}</p>
                    </div>
                    <div className="rounded-xl bg-amber-400 p-5 text-slate-950">
                      <Star className="size-5 fill-slate-900" />
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-700">Client rating</p>
                      <p className="mt-1 text-xl font-black">{professional.rating_count ? `${professional.rating_average.toFixed(1)} / 5` : "New profile"}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Professional bio</p>
                    <p className="mt-2 text-sm leading-7 text-slate-700">{professional.bio || "No professional bio has been added yet."}</p>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {client ? (
              <Card className="border-slate-200/80 shadow-lg shadow-slate-900/[0.04]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl"><HeartHandshake className="size-5 text-teal-700" /> Care profile</CardTitle>
                  <CardDescription>Information that helps your care team support you safely.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DetailItem icon={<MapPin className="size-5" />} label="Location" value={client.location} />
                    <DetailItem icon={<Phone className="size-5" />} label="Emergency contact" value={client.emergency_contact_phone} />
                    <DetailItem icon={<UserRound className="size-5" />} label="Emergency contact name" value={client.emergency_contact_name} />
                    <DetailItem icon={<UsersRound className="size-5" />} label="Relationship" value={client.emergency_contact_relationship} />
                    <DetailItem icon={<HeartHandshake className="size-5" />} label="About me" value={client.bio} className="sm:col-span-2" />
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

export function ProfilePage() {
  return (
    <AuthProvider>
      <ProfileContent />
    </AuthProvider>
  );
}

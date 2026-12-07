"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import NextLink from "next/link";
import {
  Activity,
  ArrowRight,
  Banknote,
  Bell,
  CalendarCheck,
  ChevronRight,
  CircleCheck,
  Clock3,
  ShieldCheck,
  Star,
  UserPlus,
  UsersRound,
} from "lucide-react";
import {
  EmptyState,
  IconBadge,
  KeyValue,
  LoadingState,
  Notice,
  PageContainer,
  SearchInput,
  StatCard,
  StatusPill,
  type Tone,
} from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import { Progress } from "@/src/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/src/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/src/components/ui/tooltip";
import { ProgressMetric, formatFee, formatRole, initialsForName, todayLabel, useDashboardSummary } from "@/src/features/dashboard/shared";
import { adminApi, formatApiError } from "@/src/lib/api";
import { cn } from "@/src/lib/utils";
import type {
  AdminActivityEvent,
  AdminProfessionalInsight,
  AuthUser,
  BackendDashboardSummary,
  PendingProfessionalApplication,
} from "@/src/types/auth";

/* -------------------------------------------------------------------------- */
/* Building blocks                                                            */
/* -------------------------------------------------------------------------- */

/** Categorical chart colours, checked for colour-blind separation and 3:1 contrast. */
const SERIES = ["#0d9488", "#d97706", "#4f46e5", "#db2777"] as const;

function matches(query: string, ...fields: (string | null | undefined)[]) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => field?.toLowerCase().includes(needle));
}

function relativeTime(value: string) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  if (Number.isNaN(seconds)) return "";
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

function compactNumber(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

/** Currency in short form (KES 1.2M), so headline figures fit small cards. */
function compactFee(cents: number, currency = "KES") {
  return new Intl.NumberFormat("en-KE", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(cents / 100);
}

/** A dashboard card with a ruled header, as used throughout the command centre. */
function DashCard({
  id,
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card id={id} className={cn("h-full scroll-mt-24 gap-0 overflow-hidden rounded-2xl py-0 shadow-xs", className)}>
      <div className="flex min-h-[76px] items-center justify-between gap-4 border-b px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cn("flex flex-1 flex-col px-5 py-5 sm:px-6", bodyClassName)}>{children}</div>
    </Card>
  );
}

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild variant="link" className="h-auto px-0 text-[13px] font-semibold text-foreground hover:text-primary">
      <a href={href}>{children}</a>
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/* Top bar                                                                    */
/* -------------------------------------------------------------------------- */

function CommandBar({
  user,
  query,
  onQueryChange,
  unread,
}: {
  user: AuthUser;
  query: string;
  onQueryChange: (value: string) => void;
  unread: number;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
      <div className="min-w-0 lg:w-[260px]">
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          Administration <ChevronRight className="size-3" /> {todayLabel()}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">Command centre</h1>
      </div>

      <SearchInput
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search clinicians, applications, specialties…"
        aria-label="Search clinicians and applications"
        className="w-full lg:max-w-[520px] lg:flex-1 [&_input]:h-11 [&_input]:rounded-xl [&_input]:bg-card"
      />

      <div className="flex items-center gap-2 lg:ml-auto">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="outline" size="icon" className="size-11 rounded-xl bg-card">
              <a href="#approval-queue" aria-label="Review pending applications">
                <ShieldCheck className="size-5" />
              </a>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Review applications</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="relative size-11 rounded-xl bg-card"
              aria-label={unread > 0 ? `${unread} unread notifications` : "No unread notifications"}
            >
              <Bell className="size-5" />
              {unread > 0 ? <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" /> : null}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{unread > 0 ? `${unread} unread` : "You're all caught up"}</TooltipContent>
        </Tooltip>
        <div className="flex h-11 items-center gap-2.5 rounded-full border bg-card py-1 pr-4 pl-1">
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initialsForName(user.full_name) || "A"}
            </AvatarFallback>
          </Avatar>
          <div className="leading-tight">
            <p className="max-w-[160px] truncate text-sm font-semibold">{user.full_name}</p>
            <p className="text-xs text-muted-foreground">{user.role === "super_admin" ? "Super admin" : "Administrator"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Row 1: trend, verification, revenue                                        */
/* -------------------------------------------------------------------------- */

function niceScale(max: number, ticks = 4) {
  if (max <= 0) return { top: ticks, step: 1 };
  const rough = max / ticks;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((m) => m >= rough) ?? rough;
  const niceStep = Math.max(1, step);
  return { top: Math.ceil(max / niceStep) * niceStep, step: niceStep };
}

function CareActivityCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const months = summary?.monthly_appointments ?? [];
  const max = Math.max(0, ...months.map((month) => month.count));
  const { top, step } = niceScale(max);
  const gridlines = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => top - index * step);
  const total = months.reduce((sum, month) => sum + month.count, 0);
  const label = (month: string) => new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(`${month}-01T00:00:00`));

  return (
    <DashCard title="Care activity" description={`${total.toLocaleString()} appointments booked in 6 months`}>
      {summary === null ? (
        <LoadingState label="Loading activity…" />
      ) : (
        <div className="flex flex-1 flex-col">
          <div className="relative flex h-[210px] gap-3">
            {/* Y axis + gridlines */}
            <div className="flex flex-col justify-between pb-0 text-right text-[11px] text-muted-foreground tabular-nums">
              {gridlines.map((value) => (
                <span key={value} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
                  {compactNumber(value)}
                </span>
              ))}
            </div>
            <div className="relative flex-1">
              <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
                {gridlines.map((value) => (
                  <div key={value} className={cn("border-t", value === 0 ? "border-slate-300" : "border-slate-100")} />
                ))}
              </div>
              <div className="absolute inset-0 flex items-end justify-around gap-2 px-1">
                {months.map((month, index) => {
                  const current = index === months.length - 1;
                  const height = top > 0 ? (month.count / top) * 100 : 0;
                  return (
                    <Tooltip key={month.month}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="group flex h-full w-full max-w-11 items-end rounded-t outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`${label(month.month)}: ${month.count} appointments`}
                        >
                          <span
                            className={cn(
                              "block w-full rounded-t transition-opacity group-hover:opacity-80",
                              current ? "bg-primary" : "bg-[#5fb8b1]",
                            )}
                            style={{ height: `${Math.max(height, month.count > 0 ? 2 : 0)}%` }}
                          />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {label(month.month)}: <span className="font-semibold">{month.count.toLocaleString()}</span> appointments
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-2 flex justify-around gap-2 pl-8 text-xs font-medium text-muted-foreground">
            {months.map((month, index) => (
              <span key={month.month} className={cn("w-full max-w-11 text-center", index === months.length - 1 && "font-semibold text-foreground")}>
                {label(month.month)}
              </span>
            ))}
          </div>
        </div>
      )}
    </DashCard>
  );
}

function VerificationCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const pending = summary?.professionals_pending_verification ?? 0;
  const byStatus = summary?.professionals_by_status ?? {};
  const clear = pending === 0;

  return (
    <DashCard title="Clinician verification" description="Licence review before clinicians go live">
      <div className="flex items-center gap-3.5">
        <IconBadge tone={clear ? "success" : "warning"} size="xl" className="rounded-xl">
          {clear ? <CircleCheck /> : <Clock3 />}
        </IconBadge>
        <div>
          <p className="font-semibold">{clear ? "Queue clear" : `${pending} awaiting review`}</p>
          <p className="text-sm text-muted-foreground">
            {clear ? "No applications are waiting" : "Approve or reject to keep onboarding moving"}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-2.5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Verified clinicians</dt>
          <dd className="font-semibold tabular-nums">{(byStatus.verified ?? 0).toLocaleString()}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Pending review</dt>
          <dd className={cn("font-semibold tabular-nums", !clear && "text-warning")}>{pending.toLocaleString()}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Rejected</dt>
          <dd className="font-semibold tabular-nums">{(byStatus.rejected ?? 0).toLocaleString()}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-col items-center gap-2 pt-6">
        <Button asChild size="lg" className="h-12 w-full rounded-xl shadow-sm">
          <a href="#approval-queue">
            <Activity />
            Review applications
          </a>
        </Button>
        <Button asChild variant="link" className="font-semibold text-foreground hover:text-primary">
          <NextLink href="/doctors">Open clinician directory</NextLink>
        </Button>
      </div>
    </DashCard>
  );
}

function RevenueCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const volume = summary?.payment_volume_cents ?? 0;
  const revenue = summary?.platform_revenue_cents ?? 0;
  const share = volume > 0 ? (revenue / volume) * 100 : 0;
  const completion = summary?.completion_rate ?? 0;

  return (
    <DashCard title="Revenue & care delivery" description="Paid sessions and the platform's share">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {formatFee(volume)} has been paid for sessions so far, of which {formatFee(revenue)} is platform revenue
        {volume > 0 ? ` (${Math.round(share)}%)` : ""}.
      </p>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">Platform revenue</span>
          <span className="font-semibold tabular-nums">
            {formatFee(revenue)} of {formatFee(volume)}
          </span>
        </div>
        <Progress value={share} className="mt-2 h-2 bg-slate-100 [&>*]:bg-amber-500" aria-label="Platform share of payment volume" />
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">Care completion</span>
          <span className="font-semibold tabular-nums">
            {(summary?.completed_appointments ?? 0).toLocaleString()} of {(summary?.appointments ?? 0).toLocaleString()} · {completion}%
          </span>
        </div>
        <Progress value={completion} className="mt-2 h-2 bg-slate-100" aria-label="Appointment completion rate" />
      </div>

      <div className="mt-auto pt-6">
        <CardLink href="#clinician-performance">
          <ArrowRight className="size-4" />
          See clinician performance
        </CardLink>
      </div>
    </DashCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Row 2: activity, users by role, appointments at a glance                   */
/* -------------------------------------------------------------------------- */

const activityStyle: Record<AdminActivityEvent["kind"], { icon: ReactNode; tone: Tone; href?: string }> = {
  user_joined: { icon: <UserPlus />, tone: "info" },
  verification_requested: { icon: <ShieldCheck />, tone: "warning", href: "#approval-queue" },
  payment_received: { icon: <Banknote />, tone: "success" },
  session_completed: { icon: <CalendarCheck />, tone: "brand", href: "#clinician-performance" },
};

function RecentActivityCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const events = summary?.recent_activity ?? [];

  return (
    <DashCard title="Recent activity" action={<CardLink href="#approval-queue">View queue</CardLink>} bodyClassName="py-2">
      {summary === null ? <LoadingState label="Loading activity…" /> : null}
      {summary !== null && events.length === 0 ? (
        <EmptyState compact icon={<Activity />} title="Nothing yet" description="Sign-ups, payments and sessions will show up here." />
      ) : null}
      <ul className="divide-y">
        {events.map((event, index) => {
          const style = activityStyle[event.kind];
          const body = (
            <>
              <IconBadge tone={style.tone} size="lg" className="rounded-xl">
                {style.icon}
              </IconBadge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{event.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {event.detail} · {relativeTime(event.at)}
                </p>
              </div>
              {style.href ? <ArrowRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" /> : null}
            </>
          );
          return (
            <li key={`${event.kind}-${event.at}-${index}`}>
              {style.href ? (
                <a href={style.href} className="group flex items-center gap-3.5 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {body}
                </a>
              ) : (
                <div className="flex items-center gap-3.5 py-3.5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </DashCard>
  );
}

function Donut({ segments, total, caption }: { segments: { label: string; value: number; color: string }[]; total: number; caption: string }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const gap = segments.filter((segment) => segment.value > 0).length > 1 ? 1.2 : 0;
  let offset = 0;

  return (
    <div className="relative size-[150px] shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${caption}: ${total}`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="14" />
        {total > 0
          ? segments.map((segment) => {
              const length = (segment.value / total) * circumference;
              const dash = Math.max(0, length - gap);
              const element = (
                <circle
                  key={segment.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="14"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  className="transition-opacity hover:opacity-80"
                >
                  <title>{`${segment.label}: ${segment.value.toLocaleString()}`}</title>
                </circle>
              );
              offset += length;
              return element;
            })
          : null}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-2xl font-semibold leading-none tabular-nums">{compactNumber(total)}</span>
        <span className="mt-1 text-[11px] text-muted-foreground">{caption}</span>
      </div>
    </div>
  );
}

function UsersByRoleCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const roles = summary?.users_by_role ?? {};
  const segments = [
    { label: "Patients", value: roles.client ?? 0, color: SERIES[0] },
    { label: "Clinicians", value: roles.professional ?? 0, color: SERIES[1] },
    { label: "Org admins", value: roles.organization_admin ?? 0, color: SERIES[2] },
    { label: "Administrators", value: (roles.admin ?? 0) + (roles.super_admin ?? 0), color: SERIES[3] },
  ];
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <DashCard title="Users by role" description={`${(summary?.new_users_last_30_days ?? 0).toLocaleString()} joined in the last 30 days`}>
      {summary === null ? (
        <LoadingState label="Loading users…" />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
          <Donut segments={segments} total={total} caption="users" />
          <ul className="grid w-full gap-2.5 text-sm">
            {segments.map((segment) => (
              <li key={segment.label} className="flex items-center gap-2.5">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: segment.color }} />
                <span className="flex-1 text-muted-foreground">{segment.label}</span>
                <span className="font-semibold tabular-nums">{segment.value.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashCard>
  );
}

function AppointmentsGlanceCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const counts = summary?.appointments_by_status ?? {};
  const total = summary?.appointments ?? 0;
  const rows = [
    { label: "Completed", value: counts.completed ?? 0, bar: "bg-emerald-600" },
    { label: "Confirmed & live", value: (counts.confirmed ?? 0) + (counts.in_progress ?? 0), bar: "bg-primary" },
    { label: "Awaiting payment", value: counts.pending_payment ?? 0, bar: "bg-amber-500" },
    {
      label: "Cancelled or declined",
      value: (counts.cancelled_by_client ?? 0) + (counts.cancelled_by_professional ?? 0) + (counts.declined ?? 0),
      bar: "bg-slate-400",
    },
    { label: "Missed", value: counts.no_show ?? 0, bar: "bg-red-500" },
  ];

  return (
    <DashCard
      title="Appointments at a glance"
      description={`${(summary?.appointments_last_30_days ?? total).toLocaleString()} ${summary?.appointments_last_30_days !== undefined ? "in the last 30 days" : "in total"}`}
      bodyClassName="py-2"
    >
      {summary === null ? (
        <LoadingState label="Loading appointments…" />
      ) : (
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center gap-3.5 py-3">
              <span className={cn("h-10 w-1.5 shrink-0 rounded-full", row.bar)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{row.label}</p>
                <p className="text-xs text-muted-foreground">{total > 0 ? `${Math.round((row.value / total) * 100)}% of all appointments` : "No appointments yet"}</p>
              </div>
              <span className="text-xl font-semibold tabular-nums">{compactNumber(row.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Row 3: approval queue + platform health                                    */
/* -------------------------------------------------------------------------- */

function ApprovalQueueCard({ accessToken, query }: { accessToken: string; query: string }) {
  const [applications, setApplications] = useState<PendingProfessionalApplication[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [actingProfileId, setActingProfileId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listPendingProfessionals(accessToken)
      .then((records) => {
        if (!active) return;
        setApplications(records);
        setStatus("ready");
      })
      .catch((loadError) => {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      });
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

  const visible = applications.filter(({ user, professional_profile: profile }) =>
    matches(query, user.full_name, user.email, profile.license_number, profile.location, profile.professional_type),
  );

  return (
    <DashCard
      id="approval-queue"
      title="Approval queue"
      description="First-time clinician registrations waiting for review"
      action={status === "ready" && applications.length > 0 ? <StatusPill tone="warning" label={`${applications.length} pending`} /> : undefined}
      bodyClassName="py-2"
    >
      {error ? <Notice severity="error" className="my-3">{error}</Notice> : null}
      {status === "loading" ? <LoadingState label="Loading pending clinicians…" /> : null}
      {status === "ready" && applications.length === 0 ? (
        <EmptyState compact icon={<CircleCheck />} title="All caught up" description="No clinicians are waiting for approval." />
      ) : null}
      {status === "ready" && applications.length > 0 && visible.length === 0 ? (
        <EmptyState compact title="No matching applications" description={`Nothing in the queue matches “${query}”.`} />
      ) : null}

      <ul className="divide-y">
        {visible.map((application) => {
          const profile = application.professional_profile;
          const applicant = application.user;
          const acting = actingProfileId === profile.id;

          return (
            <li key={profile.id} className="flex flex-col gap-4 py-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                  <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initialsForName(applicant.full_name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{applicant.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {applicant.email} · {formatRole(profile.professional_type)}
                  </p>
                </div>
                <div className="hidden gap-2 sm:flex">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-destructive hover:bg-danger-soft hover:text-destructive"
                    disabled={acting}
                    onClick={() => handleApplicationAction(application, "reject")}
                  >
                    Reject
                  </Button>
                  <Button size="sm" disabled={acting} onClick={() => handleApplicationAction(application, "approve")}>
                    {acting ? "Saving…" : "Approve"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/60 p-3 sm:ml-13 sm:grid-cols-4">
                <KeyValue label="Licence" value={profile.license_number} />
                <KeyValue label="Location" value={profile.location} />
                <KeyValue label="Languages" value={profile.languages?.join(", ")} />
                <KeyValue label="Experience" value={`${profile.years_experience} years`} />
              </div>

              <div className="flex gap-2 sm:hidden">
                <Button size="sm" className="flex-1" disabled={acting} onClick={() => handleApplicationAction(application, "approve")}>
                  {acting ? "Saving…" : "Approve"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-red-200 text-destructive hover:bg-danger-soft hover:text-destructive"
                  disabled={acting}
                  onClick={() => handleApplicationAction(application, "reject")}
                >
                  Reject
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </DashCard>
  );
}

function PlatformHealthCard({ summary }: { summary: BackendDashboardSummary | null }) {
  const users = summary?.users ?? 0;
  const active = summary?.active_users ?? 0;
  const newUsers = summary?.new_users_last_30_days ?? 0;
  const activeRate = users > 0 ? Math.round((active / users) * 100) : 0;
  const growthRate = users > 0 ? Math.round((newUsers / users) * 100) : 0;
  const completion = summary?.completion_rate ?? 0;

  return (
    <DashCard title="Platform health" description="Account health and care delivery">
      <div className="grid gap-6">
        <ProgressMetric
          label="Active accounts"
          value={`${activeRate}%`}
          helper={`${active.toLocaleString()} of ${users.toLocaleString()} accounts are active.`}
          progress={activeRate}
        />
        <ProgressMetric
          label="Growth in 30 days"
          value={`+${newUsers.toLocaleString()}`}
          helper={`${growthRate}% of all accounts were created this month.`}
          progress={growthRate}
        />
        <ProgressMetric
          label="Care completion"
          value={`${completion}%`}
          helper="Share of booked appointments that were completed."
          progress={completion}
        />
      </div>
    </DashCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Row 4: clinician performance                                               */
/* -------------------------------------------------------------------------- */

function ClinicianPerformanceCard({ accessToken, query }: { accessToken: string; query: string }) {
  const [doctors, setDoctors] = useState<AdminProfessionalInsight[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listProfessionalInsights(accessToken)
      .then((profiles) => {
        if (!active) return;
        setDoctors(profiles);
        setStatus("ready");
      })
      .catch((loadError) => {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const visible = useMemo(
    () =>
      doctors.filter(({ professional_profile: doctor }) =>
        matches(query, doctor.name, doctor.location, doctor.professional_type, ...(doctor.specialties ?? []).map((item) => item.name)),
      ),
    [doctors, query],
  );

  return (
    <DashCard
      id="clinician-performance"
      title="Clinician performance"
      description="Ratings, completed care and clients supported by verified clinicians"
      action={status === "ready" && doctors.length > 0 ? <StatusPill tone="brand" label={`${doctors.length} clinicians`} /> : undefined}
      bodyClassName={visible.length > 0 ? "p-0 sm:p-0" : undefined}
    >
      {status === "loading" ? <LoadingState label="Loading clinician performance…" /> : null}
      {status === "error" ? <Notice severity="error">{error}</Notice> : null}
      {status === "ready" && doctors.length === 0 ? (
        <EmptyState compact icon={<UsersRound />} title="No performance data yet" description="Verified clinicians appear here once they complete sessions." />
      ) : null}
      {status === "ready" && doctors.length > 0 && visible.length === 0 ? (
        <EmptyState compact title="No matching clinicians" description={`No clinician matches “${query}”.`} />
      ) : null}

      {visible.length > 0 ? (
        <Table className="min-w-[680px]">
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-6 text-xs text-muted-foreground">Clinician</TableHead>
              <TableHead className="text-xs text-muted-foreground">Specialty</TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">Clients</TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">Sessions</TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">Rating</TableHead>
              <TableHead className="px-6 text-xs text-muted-foreground">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(({ professional_profile: doctor, clients_served_count: clientsServed, completed_sessions_count: completedSessions }) => (
              <TableRow key={doctor.id}>
                <TableCell className="px-6 py-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="size-8">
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
                <TableCell className="px-6">
                  <StatusPill tone={doctor.accepting_clients ? "success" : "neutral"} label={doctor.accepting_clients ? "Available" : "Offline"} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </DashCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export function AdminDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const summary = useDashboardSummary(accessToken);
  const [query, setQuery] = useState("");

  return (
    <PageContainer className="max-w-[1440px] gap-5 md:gap-6">
      <CommandBar user={user} query={query} onQueryChange={setQuery} unread={summary?.unread_notifications ?? 0} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<UsersRound />} label="Platform users" value={(summary?.users ?? 0).toLocaleString()} hint={`${(summary?.active_users ?? 0).toLocaleString()} active`} />
        <StatCard icon={<ShieldCheck />} label="Awaiting verification" value={summary?.professionals_pending_verification ?? 0} hint="Clinician applications" />
        <StatCard icon={<CalendarCheck />} label="Completed sessions" value={(summary?.completed_appointments ?? 0).toLocaleString()} hint={`${summary?.completion_rate ?? 0}% completion rate`} />
        <StatCard icon={<Banknote />} label="Platform revenue" value={compactFee(summary?.platform_revenue_cents ?? 0)} hint={`${formatFee(summary?.payment_volume_cents ?? 0)} total volume`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <CareActivityCard summary={summary} />
        <VerificationCard summary={summary} />
        <RevenueCard summary={summary} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <RecentActivityCard summary={summary} />
        <UsersByRoleCard summary={summary} />
        <AppointmentsGlanceCard summary={summary} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ApprovalQueueCard accessToken={accessToken} query={query} />
        </div>
        <PlatformHealthCard summary={summary} />
      </div>

      <ClinicianPerformanceCard accessToken={accessToken} query={query} />
    </PageContainer>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { CircleCheck, History, Star, UsersRound, Video } from "lucide-react";
import { SiteFrame } from "@/src/components/AppShell";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import {
  EmptyState,
  LoadingState,
  Notice,
  PageContainer,
  PageHeader,
  Panel,
  RowList,
  SearchInput,
  SegmentedFilter,
  StatCard,
} from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { useAuth } from "@/src/features/auth/AuthContext";
import { appointmentApi, formatApiError, reviewApi } from "@/src/lib/api";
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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar className="size-9">
          <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initials(participantName)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 text-sm">
          <p className="truncate font-semibold">{participantName}</p>
          <p className={cn("truncate text-muted-foreground", isClient && "capitalize")}>{subtitle}</p>
        </div>
      </div>

      <div className="shrink-0 pl-12 sm:w-52 sm:pl-0">
        <p className="text-sm">{formatDateTime(appointment.completed_at ?? appointment.ends_at)}</p>
        <p className="text-xs text-muted-foreground">
          {mode} · {formatFee(appointment.fee_cents, appointment.currency)}
        </p>
      </div>

      <div className="flex shrink-0 pl-12 sm:w-40 sm:justify-end sm:pl-0">
        {appointment.review ? (
          <div className="sm:text-right">
            <div className="flex items-center gap-0.5 sm:justify-end" aria-label={`Rated ${appointment.review.rating} of 5`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  className={cn("size-4", index < appointment.review!.rating ? "fill-amber-400 text-amber-400" : "text-slate-300")}
                />
              ))}
            </div>
            {appointment.review.comment ? (
              <p className="max-w-40 truncate text-xs text-muted-foreground">“{appointment.review.comment}”</p>
            ) : null}
          </div>
        ) : isClient ? (
          <Button size="sm" variant="outline" onClick={() => onRate(appointment)}>
            Rate session
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Not rated</span>
        )}
      </div>
    </div>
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
      <PageContainer className="max-w-[560px]">
        <Panel>
          <EmptyState
            icon={<History />}
            title="Sign in to view session history"
            description="Completed sessions are private and only visible inside your secure workspace."
            action={
              <Button asChild>
                <NextLink href="/login">Sign in</NextLink>
              </Button>
            }
          />
        </Panel>
      </PageContainer>
    );
  }

  if (!supportedRole) {
    return (
      <PageContainer className="max-w-[560px]">
        <Notice severity="info">Completed session history is currently available to clients and professionals.</Notice>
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

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { icon: <CircleCheck />, label: "Completed", value: appointments.length },
          { icon: <Video />, label: "Virtual sessions", value: virtualCount },
          { icon: <UsersRound />, label: isClient ? "Professionals" : "Clients supported", value: uniqueParticipants },
          { icon: <Star />, label: isClient ? "Sessions rated" : "Ratings received", value: ratedCount },
        ].map((item) => (
          <StatCard key={item.label} icon={item.icon} label={item.label} value={item.value} />
        ))}
      </div>

      <Panel padded={false}>
        <div className="flex flex-col justify-between gap-3 border-b p-4 md:flex-row md:items-center">
          <SearchInput
            className="w-full md:w-[340px]"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isClient ? "Search professional or reason" : "Search client or reason"}
            aria-label="Search sessions"
          />
          <SegmentedFilter
            label="Time range"
            value={range}
            onChange={setRange}
            options={(["All time", "Last 30 days", "Last 90 days"] as HistoryRange[]).map((item) => ({ value: item, label: item }))}
          />
        </div>

        <div className="px-4 py-4 sm:px-5">
          {loadStatus === "loading" ? <LoadingState label="Loading completed sessions…" /> : null}
          {loadStatus === "error" ? <Notice severity="error">{error}</Notice> : null}
          {loadStatus === "ready" && filteredAppointments.length === 0 ? (
            <EmptyState icon={<History />} title="No completed sessions found" description="Completed sessions will appear here automatically." />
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
        </div>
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
      <SiteFrame>
        <CompletedSessionsContent />
      </SiteFrame>
  );
}

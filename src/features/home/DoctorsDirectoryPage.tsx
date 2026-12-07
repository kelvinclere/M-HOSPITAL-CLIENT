"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { UserRoundSearch } from "lucide-react";
import { SiteFrame } from "@/src/components/AppShell";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { EmptyState, LoadingState, Notice, PageContainer, PageHeader, Panel, SearchInput, SegmentedFilter } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError, professionalApi } from "@/src/lib/api";
import type { ProfessionalProfile } from "@/src/types/auth";
import type { Professional, SessionMode } from "@/src/types/platform";

type DirectoryDoctor = Professional & {
  experience: number;
};

const modeFilters: Array<"All sessions" | SessionMode> = ["All sessions", "Virtual", "Physical", "Hybrid"];

function formatRole(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatFee(cents: number, currency: string) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function sessionMode(profile: ProfessionalProfile): SessionMode {
  if (profile.virtual_fee_cents > 0 && profile.physical_fee_cents > 0) return "Hybrid";
  if (profile.physical_fee_cents > 0) return "Physical";
  return "Virtual";
}

function toDirectoryDoctor(profile: ProfessionalProfile): DirectoryDoctor {
  const specialty = profile.specialties?.[0]?.name ?? formatRole(profile.professional_type);
  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return {
    id: profile.id,
    name: profile.name,
    title: profile.headline || formatRole(profile.professional_type),
    specialty,
    languages: profile.languages?.length ? profile.languages : ["Not provided"],
    location: profile.location || "Online",
    fee: formatFee(profile.virtual_fee_cents || profile.physical_fee_cents, profile.currency),
    rating: profile.rating_count > 0 ? profile.rating_average.toFixed(1) : "New",
    sessionMode: sessionMode(profile),
    nextSlots: [profile.accepting_clients ? "Accepting appointments" : "Not currently available"],
    initials: initials || "DR",
    acceptingClients: profile.accepting_clients,
    experience: profile.years_experience,
  };
}

function DoctorsDirectoryContent() {
  const { dashboardRole } = useAuth();
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All specialties");
  const [mode, setMode] = useState<(typeof modeFilters)[number]>("All sessions");

  useEffect(() => {
    let active = true;

    professionalApi.list()
      .then((profiles) => {
        if (!active) return;
        setDoctors(profiles.map(toDirectoryDoctor));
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
  }, []);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((doctor) => doctor.specialty))).sort(),
    [doctors],
  );

  const filteredDoctors = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return doctors.filter((doctor) => {
      const matchesQuery = !normalizedQuery || [
        doctor.name,
        doctor.title,
        doctor.specialty,
        doctor.location,
        doctor.languages.join(" "),
      ].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesSpecialty = specialty === "All specialties" || doctor.specialty === specialty;
      const matchesMode = mode === "All sessions" || doctor.sessionMode === mode || doctor.sessionMode === "Hybrid";
      return matchesQuery && matchesSpecialty && matchesMode;
    });
  }, [doctors, mode, query, specialty]);

  const availableCount = doctors.filter((doctor) => doctor.acceptingClients).length;

  const clearFilters = () => {
    setQuery("");
    setSpecialty("All specialties");
    setMode("All sessions");
  };

  function bookingAction(doctor: DirectoryDoctor) {
    if (!doctor.acceptingClients) return false;
    if (dashboardRole === "client") {
      return (
        <Button size="sm" asChild>
          <NextLink href={`/?book=${encodeURIComponent(doctor.id)}`}>Book</NextLink>
        </Button>
      );
    }
    if (dashboardRole) return false;
    return (
      <Button size="sm" asChild>
        <NextLink href="/login">Sign in to book</NextLink>
      </Button>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Find a professional"
        description="Explore verified mental health professionals. Compare specialties, languages, and session options, then book when you are ready."
      />

      <Panel>
        <div className="flex flex-col gap-3 md:flex-row">
          <SearchInput
            className="flex-1"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, specialty, language, or location"
            aria-label="Search professionals"
          />
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger aria-label="Specialty" className="w-full md:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["All specialties", ...specialties].map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <SegmentedFilter
            label="Session type"
            value={mode}
            onChange={setMode}
            options={modeFilters.map((item) => ({ value: item, label: item === "All sessions" ? "All" : item === "Physical" ? "In person" : item }))}
          />
        </div>
      </Panel>

      <div>
        {status === "ready" ? (
          <p className="mb-4 text-sm text-muted-foreground">
            {filteredDoctors.length} of {doctors.length} professionals · {availableCount} accepting new clients
          </p>
        ) : null}

        {status === "loading" ? <LoadingState label="Loading verified professionals…" /> : null}
        {status === "error" ? <Notice severity="error">{error}</Notice> : null}

        {status === "ready" && filteredDoctors.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<UserRoundSearch />}
              title="No matching professionals"
              description="Try a broader search or clear one of the filters."
              action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
            />
          </Panel>
        ) : null}

        {filteredDoctors.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doctor) => (
              <ProfessionalCard key={doctor.id} professional={doctor} experience={doctor.experience} action={bookingAction(doctor)} />
            ))}
          </div>
        ) : null}
      </div>
    </PageContainer>
  );
}

export function DoctorsDirectoryPage() {
  return (
      <SiteFrame>
        <DoctorsDirectoryContent />
      </SiteFrame>
  );
}

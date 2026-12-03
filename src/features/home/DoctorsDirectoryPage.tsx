"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { PersonSearchOutlined, Search } from "@mui/icons-material";
import { Alert, Box, Button, Grid, InputAdornment, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { AppProviders, SiteFrame } from "@/src/components/AppShell";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { EmptyState, LoadingState, PageContainer, PageHeader, Panel } from "@/src/components/ui-kit";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError, professionalApi } from "@/src/lib/api";
import { tokens } from "@/src/theme/appTheme";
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
        <Button size="small" variant="contained" component={NextLink} href={`/?book=${encodeURIComponent(doctor.id)}`}>
          Book
        </Button>
      );
    }
    if (dashboardRole) return false;
    return (
      <Button size="small" variant="contained" component={NextLink} href="/login">
        Sign in to book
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
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          <TextField
            fullWidth
            size="small"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, specialty, language, or location"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" sx={{ color: tokens.textMuted }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField select size="small" value={specialty} onChange={(event) => setSpecialty(event.target.value)} sx={{ minWidth: { md: 220 } }} aria-label="Specialty">
            {["All specialties", ...specialties].map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </TextField>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode}
            onChange={(_, value: (typeof modeFilters)[number] | null) => value && setMode(value)}
            aria-label="Session type"
            sx={{
              flexShrink: 0,
              "& .MuiToggleButton-root": { textTransform: "none", px: 1.5, fontWeight: 500, color: "text.secondary", borderColor: tokens.borderStrong, whiteSpace: "nowrap" },
              "& .Mui-selected": { color: `${tokens.brandDark} !important`, bgcolor: `${tokens.brandSoft} !important`, fontWeight: 600 },
            }}
          >
            {modeFilters.map((item) => (
              <ToggleButton key={item} value={item}>
                {item === "All sessions" ? "All" : item === "Physical" ? "In person" : item}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
      </Panel>

      <Box>
        {status === "ready" ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {filteredDoctors.length} of {doctors.length} professionals · {availableCount} accepting new clients
          </Typography>
        ) : null}

        {status === "loading" ? <LoadingState label="Loading verified professionals…" /> : null}
        {status === "error" ? <Alert severity="error">{error}</Alert> : null}

        {status === "ready" && filteredDoctors.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<PersonSearchOutlined />}
              title="No matching professionals"
              description="Try a broader search or clear one of the filters."
              action={<Button variant="outlined" onClick={clearFilters}>Clear filters</Button>}
            />
          </Panel>
        ) : null}

        {filteredDoctors.length > 0 ? (
          <Grid container spacing={2}>
            {filteredDoctors.map((doctor) => (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={doctor.id}>
                <ProfessionalCard professional={doctor} experience={doctor.experience} action={bookingAction(doctor)} />
              </Grid>
            ))}
          </Grid>
        ) : null}
      </Box>
    </PageContainer>
  );
}

export function DoctorsDirectoryPage() {
  return (
    <AppProviders>
      <SiteFrame>
        <DoctorsDirectoryContent />
      </SiteFrame>
    </AppProviders>
  );
}

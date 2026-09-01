"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import {
  ArrowBack,
  CalendarMonth,
  CheckCircle,
  Language,
  LocationOn,
  Login,
  Psychology,
  Search,
  Shield,
  Star,
  Videocam,
} from "@mui/icons-material";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  Divider,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { formatApiError, professionalApi } from "@/src/lib/api";
import { appTheme } from "@/src/theme/appTheme";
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

function DoctorCard({ doctor, index }: { doctor: DirectoryDoctor; index: number }) {
  const accent = index % 3 === 1 ? "#F09537" : index % 3 === 2 ? "#2563A9" : "#115E59";
  const softAccent = index % 3 === 1 ? "#FFF3E5" : index % 3 === 2 ? "#EAF2FC" : "#E5F4F2";

  return (
    <Card
      sx={{
        height: "100%",
        borderRadius: 3,
        overflow: "hidden",
        border: "1px solid rgba(20,33,61,0.08)",
        boxShadow: "0 14px 38px rgba(20,33,61,0.08)",
        transition: "transform 180ms ease, box-shadow 180ms ease",
        "&:hover": {
          transform: "translateY(-5px)",
          boxShadow: "0 24px 52px rgba(20,33,61,0.14)",
        },
      }}
    >
      <Box sx={{ height: 7, bgcolor: accent }} />
      <CardContent sx={{ p: { xs: 2.4, sm: 2.75 }, "&:last-child": { pb: { xs: 2.4, sm: 2.75 } } }}>
        <Stack spacing={2.25}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: "center" }}>
            <Avatar sx={{ width: 58, height: 58, bgcolor: accent, fontWeight: 850, boxShadow: `0 10px 22px ${softAccent}` }}>
              {doctor.initials}
            </Avatar>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <Typography variant="h6" noWrap>{doctor.name}</Typography>
                <CheckCircle sx={{ color: "primary.main", fontSize: 18, flexShrink: 0 }} />
              </Stack>
              <Typography variant="body2" color="text.secondary" noWrap>{doctor.title}</Typography>
            </Box>
            <Chip
              label={doctor.acceptingClients ? "Available" : "Unavailable"}
              size="small"
              color={doctor.acceptingClients ? "success" : "default"}
              sx={{ alignSelf: "flex-start" }}
            />
          </Stack>

          <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip icon={<Psychology />} label={doctor.specialty} size="small" sx={{ bgcolor: softAccent, color: accent, "& .MuiChip-icon": { color: accent } }} />
            <Chip icon={<LocationOn />} label={doctor.location} size="small" variant="outlined" />
            <Chip icon={doctor.sessionMode === "Virtual" ? <Videocam /> : <CalendarMonth />} label={doctor.sessionMode} size="small" variant="outlined" />
          </Stack>

          <Paper variant="outlined" sx={{ p: 1.6, borderRadius: 2, bgcolor: "#F8FAFB", boxShadow: "none", borderColor: "rgba(20,33,61,0.07)" }}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary">Experience</Typography>
                <Typography sx={{ fontWeight: 800 }}>{doctor.experience > 0 ? `${doctor.experience} yrs` : "New"}</Typography>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary">Rating</Typography>
                <Stack direction="row" spacing={0.4} sx={{ alignItems: "center" }}>
                  <Star sx={{ color: "secondary.main", fontSize: 17 }} />
                  <Typography sx={{ fontWeight: 800 }}>{doctor.rating}</Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary">From</Typography>
                <Typography sx={{ fontWeight: 800 }} noWrap>{doctor.fee}</Typography>
              </Grid>
            </Grid>
          </Paper>

          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Language sx={{ color: "text.secondary", fontSize: 19 }} />
            <Typography variant="body2" color="text.secondary" noWrap>{doctor.languages.join(", ")}</Typography>
          </Stack>

          <Divider />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
            <Typography variant="caption" color="text.secondary">{doctor.nextSlots[0]}</Typography>
            <Button component={NextLink} href="/login" variant="contained" startIcon={<CalendarMonth />} disabled={!doctor.acceptingClients}>
              {doctor.acceptingClients ? "Sign in to book" : "Unavailable"}
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function DoctorsDirectoryPage() {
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

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100dvh", bgcolor: "#F5F8F8" }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid rgba(20,33,61,0.08)", bgcolor: "rgba(255,255,255,0.94)", backdropFilter: "blur(14px)" }}>
          <Container maxWidth="xl">
            <Toolbar disableGutters sx={{ gap: 2, minHeight: 72 }}>
              <Box sx={{ flexGrow: 1, display: "flex" }}>
                <BrandLogo width={148} priority />
              </Box>
              <Button component={NextLink} href="/" color="inherit" startIcon={<ArrowBack />} sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                Home
              </Button>
              <Button component={NextLink} href="/login" variant="contained" startIcon={<Login />}>Sign in</Button>
            </Toolbar>
          </Container>
        </AppBar>

        <Box
          component="section"
          sx={{
            color: "white",
            py: { xs: 6, md: 8 },
            overflow: "hidden",
            background: "radial-gradient(circle at 82% 18%, rgba(240,149,55,0.24), transparent 24%), linear-gradient(118deg, #115E59 0%, #0B4642 64%, #14213D 125%)",
          }}
        >
          <Container maxWidth="lg">
            <Grid container spacing={4} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Stack spacing={2}>
                  <Chip icon={<Shield />} label="Verified professional directory" sx={{ width: "fit-content", bgcolor: "rgba(255,255,255,0.12)", color: "white", border: "1px solid rgba(255,255,255,0.16)", "& .MuiChip-icon": { color: "secondary.main" } }} />
                  <Typography variant="h1" sx={{ color: "white", fontSize: { xs: "2.5rem", md: "4rem" }, maxWidth: 720 }}>
                    Find care that feels right for you.
                  </Typography>
                  <Typography sx={{ color: "rgba(255,255,255,0.74)", maxWidth: 650, fontSize: { xs: 16, md: 18 }, lineHeight: 1.7 }}>
                    Explore verified mental-health professionals, compare specialties and session options, then choose your next step with confidence.
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <Grid container spacing={1.25}>
                  {[
                    { value: doctors.length.toString(), label: "Verified profiles" },
                    { value: availableCount.toString(), label: "Accepting clients" },
                    { value: specialties.length.toString(), label: "Specialties" },
                  ].map((item) => (
                    <Grid size={{ xs: 4 }} key={item.label}>
                      <Paper sx={{ p: { xs: 1.5, sm: 2 }, height: "100%", bgcolor: "rgba(255,255,255,0.1)", color: "white", border: "1px solid rgba(255,255,255,0.13)", boxShadow: "none", backdropFilter: "blur(8px)" }}>
                        <Typography variant="h5" sx={{ color: "white" }}>{status === "loading" ? "—" : item.value}</Typography>
                        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)" }}>{item.label}</Typography>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </Grid>
            </Grid>
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
          <Stack spacing={3}>
            <Paper sx={{ p: { xs: 2, md: 2.5 }, mt: { xs: -7, md: -9 }, position: "relative", zIndex: 2, borderRadius: 3, border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 22px 55px rgba(20,33,61,0.14)" }}>
              <Stack spacing={2}>
                <TextField
                  fullWidth
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by doctor, specialty, language, or location"
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><Search color="primary" /></InputAdornment>,
                    },
                  }}
                  sx={{ "& .MuiOutlinedInput-root": { bgcolor: "#F8FAFB", borderRadius: 2 } }}
                />
                <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: "wrap" }}>
                  {["All specialties", ...specialties].map((item) => (
                    <Chip key={item} label={item} clickable onClick={() => setSpecialty(item)} color={specialty === item ? "primary" : "default"} variant={specialty === item ? "filled" : "outlined"} />
                  ))}
                </Stack>
                <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5, fontWeight: 750 }}>SESSION TYPE</Typography>
                  {modeFilters.map((item) => (
                    <Chip key={item} label={item} clickable onClick={() => setMode(item)} color={mode === item ? "secondary" : "default"} variant={mode === item ? "filled" : "outlined"} />
                  ))}
                </Stack>
              </Stack>
            </Paper>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}>
              <Box>
                <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 900, letterSpacing: 1.4 }}>CARE PROFESSIONALS</Typography>
                <Typography variant="h4">Browse verified doctors</Typography>
              </Box>
              {status === "ready" ? <Typography color="text.secondary">Showing {filteredDoctors.length} of {doctors.length}</Typography> : null}
            </Stack>

            {status === "loading" ? (
              <Paper sx={{ p: 5, textAlign: "center" }}>
                <CircularProgress size={28} />
                <Typography color="text.secondary" sx={{ mt: 1.5 }}>Loading verified professionals...</Typography>
              </Paper>
            ) : null}

            {status === "error" ? <Alert severity="error">{error}</Alert> : null}

            {status === "ready" && filteredDoctors.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 5, textAlign: "center", borderStyle: "dashed", boxShadow: "none" }}>
                <Search sx={{ color: "primary.main", fontSize: 38 }} />
                <Typography variant="h6" sx={{ mt: 1 }}>No matching doctors</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>Try a broader search or clear one of the filters.</Typography>
                <Button sx={{ mt: 2 }} onClick={() => { setQuery(""); setSpecialty("All specialties"); setMode("All sessions"); }}>Clear filters</Button>
              </Paper>
            ) : null}

            {filteredDoctors.length > 0 ? (
              <Grid container spacing={2.5}>
                {filteredDoctors.map((doctor, index) => (
                  <Grid size={{ xs: 12, md: 6, lg: 4 }} key={doctor.id}>
                    <DoctorCard doctor={doctor} index={index} />
                  </Grid>
                ))}
              </Grid>
            ) : null}
          </Stack>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

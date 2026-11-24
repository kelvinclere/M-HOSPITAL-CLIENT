"use client";

import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import Image from "next/image";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import {
  AccountCircle,
  AdminPanelSettings,
  ArrowBack,
  ArrowForward,
  AssignmentTurnedIn,
  AutoAwesome,
  Badge,
  CalendarMonth,
  CheckCircle,
  Close,
  DashboardRounded,
  DeleteOutline,
  Email,
  Forum,
  Groups,
  HealthAndSafety,
  Language,
  Login,
  LocationOn,
  ManageAccounts,
  MenuRounded,
  Notifications,
  Paid,
  Phone,
  PersonSearch,
  Psychology,
  Schedule,
  Search,
  Shield,
  Star,
  Videocam,
} from "@mui/icons-material";
import {
  AppBar,
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  CssBaseline,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  Drawer,
  Grid,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  CircularProgress,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { BrandLogo } from "@/src/components/BrandLogo";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { adminApi, appointmentApi, dashboardApi, formatApiError, paymentApi, professionalApi, reviewApi, verificationApi } from "@/src/lib/api";
import {
  adminWorkspace,
  appointments,
  notifications,
  professionalWorkspace,
  roleProfiles,
  specialties,
} from "@/src/data/platform";
import { appTheme } from "@/src/theme/appTheme";
import { formatMeetingDuration, MIN_BOOKING_NOTICE_MS, sessionJoinState, sessionRoomHref, toLocalInputValue } from "@/src/lib/sessionTiming";
import type { AdminProfessionalInsight, AuthSession, AuthUser, BackendAppointment, BackendAppointmentStatus, BackendDashboardSummary, PendingProfessionalApplication, ProfessionalProfile, UpdateProfilePayload } from "@/src/types/auth";
import type { Appointment, AppointmentStatus, Professional, RoleKey, SessionMode, WorkspaceItem } from "@/src/types/platform";

const roleIcons: Record<RoleKey, ReactElement> = {
  client: <AccountCircle />,
  professional: <Psychology />,
  organization: <Groups />,
  admin: <ManageAccounts />,
};

function statusColor(status: AppointmentStatus) {
  if (status === "Accepted" || status === "Confirmed" || status === "Completed") return "success";
  if (status === "Requested" || status === "In progress") return "warning";
  return "default";
}

function useDashboardSummary(accessToken: string) {
  const [summary, setSummary] = useState<BackendDashboardSummary | null>(null);

  useEffect(() => {
    let active = true;

    dashboardApi.show(accessToken)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) setSummary(null);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  return summary;
}

function AppShell({
  activeRole,
  userName,
  onOpenDoctors,
  onOpenCompletedSessions,
  onOpenVirtualCare,
  onOpenProfile,
  onLogout,
  children,
}: {
  activeRole: RoleKey | null;
  userName?: string;
  onOpenDoctors: () => void;
  onOpenCompletedSessions: () => void;
  onOpenVirtualCare: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const drawerWidth = 264;
  const roleLabel = activeRole ? roleProfiles.find((role) => role.key === activeRole)?.label : undefined;
  const workspaceTitle = activeRole === "client"
    ? "Patient dashboard"
    : activeRole === "professional"
      ? "Clinical dashboard"
      : activeRole === "organization"
        ? "Organization dashboard"
        : "Admin dashboard";

  const runSidebarAction = (action: () => void) => {
    setMobileSidebarOpen(false);
    action();
  };

  const sidebar = activeRole ? (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "#115E59", color: "white" }}>
      <Stack spacing={0.5} sx={{ alignItems: "flex-start", px: 2.5, py: 1.4, minHeight: 78, borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
        <Box sx={{ display: "flex", bgcolor: "white", borderRadius: 1, px: 0.75, py: 0.35 }}>
          <BrandLogo width={154} priority />
        </Box>
        <Box>
          <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.62)" }}>
            Care workspace
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ px: 2.5, pt: 3, pb: 1 }}>
        <Typography variant="overline" sx={{ color: "rgba(255,255,255,0.5)", fontWeight: 800, letterSpacing: 1.5 }}>
          Workspace
        </Typography>
      </Box>
      <List sx={{ px: 1.5, py: 0 }}>
        {[
          {
            label: "Dashboard",
            icon: <DashboardRounded />,
            action: () => window.scrollTo({ top: 0, behavior: "smooth" }),
            selected: true,
          },
          {
            label: activeRole === "admin" ? "Operations" : activeRole === "organization" ? "Team activity" : "Appointments",
            icon: activeRole === "admin" ? <ManageAccounts /> : activeRole === "organization" ? <Groups /> : <CalendarMonth />,
            action: () => document.getElementById(
              activeRole === "admin" ? "admin-work" : activeRole === "organization" ? "organization-work" : "appointments",
            )?.scrollIntoView({ behavior: "smooth", block: "start" }),
          },
          ...(activeRole === "client" || activeRole === "professional" ? [{
            label: "Completed sessions",
            icon: <CheckCircle />,
            action: onOpenCompletedSessions,
          }] : []),
          {
            label: "Find professionals",
            icon: <PersonSearch />,
            action: activeRole === "client"
              ? () => document.getElementById("care-professionals")?.scrollIntoView({ behavior: "smooth", block: "start" })
              : onOpenDoctors,
          },
          { label: "Virtual care", icon: <AutoAwesome />, action: onOpenVirtualCare },
          { label: "My profile", icon: <AccountCircle />, action: onOpenProfile },
        ].map((item) => (
          <ListItemButton
            key={item.label}
            selected={item.selected}
            onClick={() => runSidebarAction(item.action)}
            sx={{
              mb: 0.75,
              minHeight: 48,
              borderRadius: 1.5,
              color: "rgba(255,255,255,0.82)",
              "& .MuiListItemIcon-root": { color: "inherit" },
              "&.Mui-selected": { bgcolor: "#F09537", color: "white" },
              "&.Mui-selected:hover": { bgcolor: "#D98026" },
              "&:hover": { bgcolor: "rgba(255,255,255,0.1)", color: "white" },
            }}
          >
            <ListItemIcon sx={{ minWidth: 42 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 700, fontSize: 14.5 }} />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ mt: "auto", p: 1.5 }}>
        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)", mb: 1.5 }} />
        <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", px: 1, pb: 1.5, minWidth: 0 }}>
          <Avatar sx={{ width: 38, height: 38, bgcolor: "rgba(255,255,255,0.14)", color: "white" }}>
            {roleIcons[activeRole]}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ color: "white", fontWeight: 750 }} noWrap>
              {userName ?? roleLabel}
            </Typography>
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.58)" }} noWrap>
              {roleLabel}
            </Typography>
          </Box>
        </Stack>
        <ListItemButton
          onClick={() => runSidebarAction(onLogout)}
          sx={{ borderRadius: 1.5, color: "rgba(255,255,255,0.78)", "& .MuiListItemIcon-root": { color: "inherit" }, "&:hover": { bgcolor: "rgba(255,255,255,0.1)", color: "white" } }}
        >
          <ListItemIcon sx={{ minWidth: 42 }}><Login sx={{ transform: "rotate(180deg)" }} /></ListItemIcon>
          <ListItemText primary="Log out" primaryTypographyProps={{ fontWeight: 700, fontSize: 14.5 }} />
        </ListItemButton>
      </Box>
    </Box>
  ) : null;

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        {activeRole ? (
          <Box sx={{ display: "flex", minHeight: "100vh" }}>
            <Box component="nav" aria-label="Application navigation" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
              <Drawer
                variant="temporary"
                open={mobileSidebarOpen}
                onClose={() => setMobileSidebarOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: drawerWidth, border: 0 } }}
              >
                {sidebar}
              </Drawer>
              <Drawer
                variant="permanent"
                open
                sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": { width: drawerWidth, border: 0 } }}
              >
                {sidebar}
              </Drawer>
            </Box>

            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid rgba(20, 33, 61, 0.08)" }}>
                <Toolbar sx={{ gap: 1.5, px: { xs: 1.5, sm: 2.5 }, minHeight: { xs: 66, sm: 72 } }}>
                  <IconButton
                    aria-label="Open navigation"
                    onClick={() => setMobileSidebarOpen(true)}
                    sx={{ display: { md: "none" }, color: "primary.main" }}
                  >
                    <MenuRounded />
                  </IconButton>
                  <Stack direction="row" spacing={1.2} sx={{ flexGrow: 1, minWidth: 0, alignItems: "center" }}>
                    <Box sx={{ display: { xs: "flex", md: "none" } }}>
                      <BrandLogo width={92} />
                    </Box>
                    <Typography variant="h6" noWrap sx={{ display: { xs: "none", sm: "block" } }}>{workspaceTitle}</Typography>
                  </Stack>
                  <Chip
                    icon={roleIcons[activeRole]}
                    label={userName ?? roleLabel}
                    onClick={onOpenProfile}
                    sx={{ cursor: "pointer", maxWidth: { xs: 150, sm: 260 }, "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }}
                  />
                  <Button variant="outlined" onClick={onLogout} sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                    Log out
                  </Button>
                </Toolbar>
              </AppBar>
              <Box component="main">{children}</Box>
            </Box>
          </Box>
        ) : (
          <>
            <AppBar
              position="sticky"
              color="inherit"
              elevation={0}
              sx={{
                bgcolor: "rgba(255,255,255,0.82)",
                backdropFilter: "saturate(180%) blur(14px)",
                WebkitBackdropFilter: "saturate(180%) blur(14px)",
                borderBottom: "1px solid rgba(20, 33, 61, 0.07)",
              }}
            >
              <Container maxWidth="lg" disableGutters sx={{ px: { xs: 2, sm: 3 } }}>
                <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 68, md: 76 } }}>
                  <Box sx={{ flexGrow: 1, display: "flex" }}>
                    <BrandLogo width={148} priority />
                  </Box>
                  <Stack direction="row" spacing={{ xs: 1, md: 3 }} sx={{ alignItems: "center" }}>
                    <Stack direction="row" spacing={0.5} sx={{ display: { xs: "none", md: "flex" } }}>
                      {[
                        { label: "Doctors", onClick: onOpenDoctors },
                        { label: "Services", href: "#services" },
                        { label: "Virtual Care", onClick: onOpenVirtualCare },
                      ].map((link) => (
                        <Button
                          key={link.label}
                          color="inherit"
                          href={link.href}
                          onClick={link.onClick}
                          sx={{
                            position: "relative",
                            px: 1.75,
                            color: "text.secondary",
                            fontWeight: 650,
                            "&::after": {
                              content: "''",
                              position: "absolute",
                              left: 14,
                              right: 14,
                              bottom: 8,
                              height: 2,
                              borderRadius: 2,
                              bgcolor: "secondary.main",
                              transform: "scaleX(0)",
                              transition: "transform 200ms ease",
                            },
                            "&:hover": { bgcolor: "transparent", color: "primary.main" },
                            "&:hover::after": { transform: "scaleX(1)" },
                          }}
                        >
                          {link.label}
                        </Button>
                      ))}
                    </Stack>
                    <Button
                      component={NextLink}
                      href="/login"
                      variant="contained"
                      startIcon={<Login />}
                      sx={{ borderRadius: 999, px: 2.5, boxShadow: "0 8px 20px rgba(17,94,89,0.22)", "&:hover": { boxShadow: "0 10px 24px rgba(17,94,89,0.3)" } }}
                    >
                      Log in
                    </Button>
                  </Stack>
                </Toolbar>
              </Container>
            </AppBar>
            {children}
          </>
        )}
      </Box>
    </ThemeProvider>
  );
}

type ScreeningToolKey = "mood" | "anxiety";

type ScreeningQuestion = {
  id: string;
  text: string;
};

type ScreeningTool = {
  key: ScreeningToolKey;
  title: string;
  helper: string;
  questions: ScreeningQuestion[];
  resultLabel: (score: number) => string;
};

const screeningOptions = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Several days" },
  { value: 2, label: "More than half" },
  { value: 3, label: "Nearly every day" },
];

const screeningTools: ScreeningTool[] = [
  {
    key: "mood",
    title: "Mood check",
    helper: "Over the last 2 weeks, how often have you been bothered by these problems?",
    questions: [
      { id: "mood-interest", text: "Little interest or pleasure in doing things" },
      { id: "mood-down", text: "Feeling down, depressed, or hopeless" },
      { id: "mood-sleep", text: "Trouble sleeping, staying asleep, or sleeping too much" },
      { id: "mood-energy", text: "Feeling tired or having little energy" },
      { id: "mood-appetite", text: "Poor appetite or overeating" },
      { id: "mood-worth", text: "Feeling bad about yourself or that you have let yourself or your family down" },
      { id: "mood-focus", text: "Trouble concentrating on things" },
      { id: "mood-motion", text: "Moving or speaking slowly, or being so restless that others could notice" },
      { id: "mood-harm", text: "Thoughts that you would be better off dead or of hurting yourself" },
    ],
    resultLabel: (score) => {
      if (score <= 4) return "minimal mood symptoms";
      if (score <= 9) return "mild mood symptoms";
      if (score <= 14) return "moderate mood symptoms";
      if (score <= 19) return "moderately severe mood symptoms";
      return "severe mood symptoms";
    },
  },
  {
    key: "anxiety",
    title: "Anxiety check",
    helper: "Over the last 2 weeks, how often have you been bothered by these problems?",
    questions: [
      { id: "anxiety-nervous", text: "Feeling nervous, anxious, or on edge" },
      { id: "anxiety-control", text: "Not being able to stop or control worrying" },
      { id: "anxiety-worry", text: "Worrying too much about different things" },
      { id: "anxiety-relax", text: "Trouble relaxing" },
      { id: "anxiety-restless", text: "Being so restless that it is hard to sit still" },
      { id: "anxiety-irritable", text: "Becoming easily annoyed or irritable" },
      { id: "anxiety-fear", text: "Feeling afraid as if something awful might happen" },
    ],
    resultLabel: (score) => {
      if (score <= 4) return "minimal anxiety symptoms";
      if (score <= 9) return "mild anxiety symptoms";
      if (score <= 14) return "moderate anxiety symptoms";
      return "severe anxiety symptoms";
    },
  },
];

function buildScreeningSummary(tool: ScreeningTool, responses: Record<string, number>) {
  const answered = tool.questions.filter((question) => responses[question.id] !== undefined);
  const score = answered.reduce((total, question) => total + responses[question.id], 0);
  const maxScore = tool.questions.length * 3;
  const complete = answered.length === tool.questions.length;
  const selfHarmResponse = responses["mood-harm"] ?? 0;

  return {
    answeredCount: answered.length,
    complete,
    maxScore,
    score,
    selfHarmResponse,
    label: complete ? tool.resultLabel(score) : "screening in progress",
  };
}

function ScreeningQuestionnaire() {
  const [activeToolKey, setActiveToolKey] = useState<ScreeningToolKey>("mood");
  const [responses, setResponses] = useState<Record<ScreeningToolKey, Record<string, number>>>({
    mood: {},
    anxiety: {},
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const activeTool = screeningTools.find((tool) => tool.key === activeToolKey) ?? screeningTools[0];
  const activeResponses = responses[activeTool.key];
  const summary = buildScreeningSummary(activeTool, activeResponses);
  const currentQuestion = activeTool.questions[currentQuestionIndex];
  const currentResponse = currentQuestion ? activeResponses[currentQuestion.id] : undefined;
  const progress = showResults ? 100 : (summary.answeredCount / activeTool.questions.length) * 100;

  function setResponse(questionId: string, value: number) {
    setResponses((current) => ({
      ...current,
      [activeTool.key]: {
        ...current[activeTool.key],
        [questionId]: value,
      },
    }));
  }

  function resetActiveTool() {
    setResponses((current) => ({
      ...current,
      [activeTool.key]: {},
    }));
    setCurrentQuestionIndex(0);
    setShowResults(false);
  }

  function selectTool(toolKey: ScreeningToolKey) {
    setActiveToolKey(toolKey);
    setCurrentQuestionIndex(0);
    setShowResults(false);
  }

  function goBack() {
    if (showResults) {
      setShowResults(false);
      setCurrentQuestionIndex(activeTool.questions.length - 1);
      return;
    }

    setCurrentQuestionIndex((current) => Math.max(0, current - 1));
  }

  function goNext() {
    if (currentResponse === undefined) return;

    if (currentQuestionIndex === activeTool.questions.length - 1) {
      setShowResults(true);
      return;
    }

    setCurrentQuestionIndex((current) => current + 1);
  }

  const steps = [
    { number: "1", title: "Choose a check-in", helper: activeTool.title, complete: true },
    { number: "2", title: "Answer the questions", helper: `About ${activeTool.questions.length * 12} seconds`, complete: summary.complete },
    { number: "3", title: "Review your result", helper: "Personalized next steps", complete: showResults },
  ];
  const scorePercent = summary.maxScore ? (summary.score / summary.maxScore) * 100 : 0;
  const enter = {
    animation: `${fadeUp} 420ms cubic-bezier(0.2, 0.7, 0.2, 1) both`,
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  };

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", bgcolor: "#F6F8FA" }}>
      {/* Header */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          color: "white",
          background: "linear-gradient(125deg, #0B4642 0%, #115E59 55%, #1B7D74 100%)",
          px: { xs: 2, sm: 3, md: 3.5 },
          pt: { xs: 2.25, md: 2.75 },
          pb: { xs: 2, md: 2.5 },
          pr: { xs: 7, md: 9 },
        }}
      >
        <Box aria-hidden sx={{ position: "absolute", width: 260, height: 260, right: -70, top: -150, borderRadius: "50%", background: "radial-gradient(circle, rgba(240,149,55,0.32), transparent 70%)" }} />
        <Stack spacing={2} sx={{ position: "relative" }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
            <Box>
              <Eyebrow light>Guided check-in</Eyebrow>
              <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: { xs: "1.3rem", md: "1.6rem" }, letterSpacing: "-0.02em", lineHeight: 1.2, mt: 0.25 }}>
                Understand how you have been feeling
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mt: 0.6, color: "rgba(255,255,255,0.75)" }}>
                <Schedule sx={{ fontSize: 16 }} />
                <Typography variant="body2">One question at a time. About 2 minutes to complete.</Typography>
              </Stack>
            </Box>
            <Stack
              direction="row"
              role="tablist"
              aria-label="Choose a check-in"
              sx={{ alignSelf: { xs: "flex-start", md: "center" }, p: 0.5, borderRadius: 999, bgcolor: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.16)" }}
            >
              {screeningTools.map((tool) => {
                const active = tool.key === activeTool.key;
                return (
                  <Button
                    key={tool.key}
                    role="tab"
                    aria-selected={active}
                    size="small"
                    onClick={() => selectTool(tool.key)}
                    sx={{
                      minHeight: 36,
                      px: 2,
                      borderRadius: 999,
                      color: active ? "white" : "rgba(255,255,255,0.8)",
                      bgcolor: active ? "secondary.main" : "transparent",
                      boxShadow: active ? "0 6px 16px rgba(240,149,55,0.4)" : "none",
                      transition: "all 200ms ease",
                      "&:hover": { bgcolor: active ? "secondary.dark" : "rgba(255,255,255,0.12)" },
                    }}
                  >
                    {tool.title}
                  </Button>
                );
              })}
            </Stack>
          </Stack>

          <Box>
            <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.9 }}>
              <Typography variant="body2" sx={{ fontWeight: 750 }}>
                {showResults ? "Check-in complete" : `Question ${currentQuestionIndex + 1} of ${activeTool.questions.length}`}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "#FFC27A" }}>
                {Math.round(progress)}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 8,
                borderRadius: 8,
                bgcolor: "rgba(255,255,255,0.16)",
                "& .MuiLinearProgress-bar": { borderRadius: 8, background: "linear-gradient(90deg, #F6AE5F, #F09537)" },
              }}
            />
          </Box>
        </Stack>
      </Box>

      {/* Body */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: { xs: 2, sm: 2.5, md: 3 } }}>
        <Stack spacing={2} sx={{ minHeight: "100%" }}>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: "flex-start", px: 2, py: 1.25, borderRadius: 3, bgcolor: "rgba(17,94,89,0.06)", border: "1px solid rgba(17,94,89,0.12)" }}
          >
            <HealthAndSafety sx={{ fontSize: 20, color: "primary.main", mt: 0.15 }} />
            <Typography variant="body2" sx={{ color: "text.primary", lineHeight: 1.6 }}>
              This check-in is not a diagnosis. If you may hurt yourself or someone else, contact local emergency services or a trusted person now.
            </Typography>
          </Stack>

          <Grid container spacing={2.5} sx={{ flex: 1 }}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Paper
                elevation={0}
                sx={{ height: "100%", p: { xs: 2.25, md: 3.25 }, borderRadius: 4, bgcolor: "white", border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 18px 40px rgba(11,70,66,0.06)" }}
              >
                {showResults ? (
                  <Stack key={`result-${activeTool.key}`} spacing={2.5} sx={{ ...enter, height: "100%", justifyContent: "center" }}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={3} sx={{ alignItems: { sm: "center" } }}>
                      <Box sx={{ position: "relative", width: 124, height: 124, flexShrink: 0 }}>
                        <CircularProgress variant="determinate" value={100} size={124} thickness={4} sx={{ position: "absolute", color: "rgba(17,94,89,0.1)" }} />
                        <CircularProgress
                          variant="determinate"
                          value={scorePercent}
                          size={124}
                          thickness={4}
                          sx={{ position: "absolute", color: summary.selfHarmResponse > 0 ? "error.main" : "primary.main", "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }}
                        />
                        <Stack sx={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
                          <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: "2rem", lineHeight: 1, color: "text.primary" }}>{summary.score}</Typography>
                          <Typography variant="caption" color="text.secondary">of {summary.maxScore}</Typography>
                        </Stack>
                      </Box>
                      <Box>
                        <Typography variant="overline" sx={{ color: "secondary.dark", fontWeight: 800, letterSpacing: 1.6 }}>
                          Your {activeTool.title.toLowerCase()} result
                        </Typography>
                        <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: { xs: "1.6rem", md: "2rem" }, letterSpacing: "-0.02em", lineHeight: 1.15, mt: 0.25 }}>
                          {summary.label.charAt(0).toUpperCase() + summary.label.slice(1)}
                        </Typography>
                        <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
                          Your score is {summary.score} out of {summary.maxScore}. This is a starting point for a conversation, not a clinical diagnosis.
                        </Typography>
                      </Box>
                    </Stack>
                    {summary.selfHarmResponse > 0 ? (
                      <Alert severity="error" sx={{ borderRadius: 3 }}>
                        You marked thoughts of self-harm. Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
                      </Alert>
                    ) : null}
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                      <Button
                        variant="contained"
                        size="large"
                        startIcon={<Psychology />}
                        onClick={() => selectTool(activeTool.key === "mood" ? "anxiety" : "mood")}
                        sx={{ borderRadius: 999, px: 3, boxShadow: "0 12px 26px rgba(17,94,89,0.24)" }}
                      >
                        Try the {activeTool.key === "mood" ? "anxiety" : "mood"} check
                      </Button>
                      <Button
                        variant="outlined"
                        size="large"
                        onClick={() => { setShowResults(false); setCurrentQuestionIndex(0); }}
                        sx={{ borderRadius: 999, px: 3 }}
                      >
                        Review answers
                      </Button>
                    </Stack>
                  </Stack>
                ) : (
                  <Stack spacing={2.25} sx={{ height: "100%" }}>
                    <Box key={currentQuestion.id} sx={enter}>
                      <Typography variant="overline" sx={{ color: "secondary.dark", fontWeight: 800, letterSpacing: 1.6 }}>
                        Over the last 2 weeks
                      </Typography>
                      <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: { xs: "1.35rem", md: "1.7rem" }, letterSpacing: "-0.02em", lineHeight: 1.25, mt: 0.25 }}>
                        {currentQuestion.text}
                      </Typography>
                      <Typography color="text.secondary" sx={{ mt: 0.75 }}>
                        How often has this bothered you?
                      </Typography>
                    </Box>

                    <Grid container spacing={1.25} role="radiogroup" aria-label={currentQuestion.text}>
                      {screeningOptions.map((option) => {
                        const selected = currentResponse === option.value;
                        return (
                          <Grid size={{ xs: 12, sm: 6 }} key={option.value}>
                            <Button
                              fullWidth
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setResponse(currentQuestion.id, option.value)}
                              sx={{
                                justifyContent: "flex-start",
                                minHeight: 60,
                                px: 1.75,
                                borderRadius: 3,
                                fontSize: 15,
                                fontWeight: 700,
                                textAlign: "left",
                                color: selected ? "white" : "text.primary",
                                bgcolor: selected ? "primary.main" : "#F7F9FA",
                                border: "1.5px solid",
                                borderColor: selected ? "primary.main" : "rgba(20,33,61,0.08)",
                                boxShadow: selected ? "0 12px 26px rgba(17,94,89,0.25)" : "none",
                                transition: "all 180ms ease",
                                "&:hover": {
                                  bgcolor: selected ? "primary.dark" : "rgba(17,94,89,0.06)",
                                  borderColor: selected ? "primary.dark" : "rgba(17,94,89,0.35)",
                                  transform: "translateY(-1px)",
                                },
                              }}
                            >
                              <Box
                                component="span"
                                sx={{
                                  width: 32,
                                  height: 32,
                                  mr: 1.5,
                                  flexShrink: 0,
                                  borderRadius: "50%",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  bgcolor: selected ? "rgba(255,255,255,0.2)" : "white",
                                  border: selected ? 0 : "1px solid rgba(17,94,89,0.18)",
                                  color: selected ? "white" : "primary.main",
                                  fontSize: 13.5,
                                  fontWeight: 800,
                                }}
                              >
                                {selected ? <CheckCircle sx={{ fontSize: 20 }} /> : option.value + 1}
                              </Box>
                              {option.label}
                            </Button>
                          </Grid>
                        );
                      })}
                    </Grid>

                    {currentQuestion.id === "mood-harm" && currentResponse !== undefined && currentResponse > 0 ? (
                      <Alert severity="error" sx={{ borderRadius: 3 }}>
                        Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
                      </Alert>
                    ) : null}

                    <Stack direction="row" spacing={1.2} sx={{ justifyContent: "space-between", alignItems: "center", mt: "auto", pt: 1 }}>
                      <Button startIcon={<ArrowBack />} disabled={currentQuestionIndex === 0} onClick={goBack} sx={{ borderRadius: 999, px: 2 }}>
                        Back
                      </Button>
                      <Button
                        variant="contained"
                        size="large"
                        endIcon={<ArrowForward />}
                        disabled={currentResponse === undefined}
                        onClick={goNext}
                        sx={{
                          borderRadius: 999,
                          px: 3,
                          boxShadow: currentResponse === undefined ? "none" : "0 12px 26px rgba(17,94,89,0.26)",
                          "& .MuiButton-endIcon": { transition: "transform 180ms ease" },
                          "&:hover .MuiButton-endIcon": { transform: "translateX(4px)" },
                        }}
                      >
                        {currentQuestionIndex === activeTool.questions.length - 1 ? "See my result" : "Next question"}
                      </Button>
                    </Stack>
                  </Stack>
                )}
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }} sx={{ display: { xs: "none", md: "block" } }}>
              <Paper elevation={0} sx={{ p: 3, height: "100%", borderRadius: 4, bgcolor: "white", border: "1px solid rgba(20,33,61,0.07)" }}>
                <Stack spacing={2.5} sx={{ height: "100%" }}>
                  <Box>
                    <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: "1.1rem" }}>Your progress</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {summary.answeredCount} of {activeTool.questions.length} questions answered
                    </Typography>
                  </Box>
                  <Box sx={{ position: "relative" }}>
                    <Box aria-hidden sx={{ position: "absolute", left: 17, top: 22, bottom: 22, width: 2, bgcolor: "rgba(17,94,89,0.12)" }} />
                    <Stack spacing={2.5}>
                      {steps.map((step, index) => {
                        const active = showResults ? index === 2 : index === 1;
                        return (
                          <Stack key={step.title} direction="row" spacing={1.75} sx={{ position: "relative", alignItems: "flex-start", opacity: active || step.complete ? 1 : 0.55 }}>
                            <Box
                              sx={{
                                width: 36,
                                height: 36,
                                flexShrink: 0,
                                display: "grid",
                                placeItems: "center",
                                borderRadius: "50%",
                                fontSize: 14,
                                fontWeight: 800,
                                bgcolor: step.complete ? "primary.main" : active ? "secondary.main" : "white",
                                color: step.complete || active ? "white" : "text.secondary",
                                border: step.complete || active ? 0 : "1.5px solid rgba(20,33,61,0.14)",
                                boxShadow: active && !step.complete ? "0 0 0 5px rgba(240,149,55,0.18)" : "0 0 0 4px white",
                                transition: "all 220ms ease",
                              }}
                            >
                              {step.complete ? <CheckCircle sx={{ fontSize: 19 }} /> : step.number}
                            </Box>
                            <Box sx={{ pt: 0.25 }}>
                              <Typography variant="body2" sx={{ fontWeight: 800 }}>{step.title}</Typography>
                              <Typography variant="caption" color="text.secondary">{step.helper}</Typography>
                            </Box>
                          </Stack>
                        );
                      })}
                    </Stack>
                  </Box>
                  <Box sx={{ mt: "auto" }}>
                    <Divider sx={{ mb: 1.5 }} />
                    <Button variant="text" size="small" onClick={resetActiveTool} sx={{ color: "text.secondary", px: 1, "&:hover": { color: "primary.main" } }}>
                      Start this check-in again
                    </Button>
                  </Box>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Box>
    </Box>
  );
}

const pulseRing = keyframes`
  0% { transform: scale(0.9); opacity: 0.7; }
  100% { transform: scale(1.6); opacity: 0; }
`;

function VirtualCareAssistant() {
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          height: "100%",
          overflowY: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: { xs: 2.5, sm: 5 },
          py: { xs: 6, sm: 6 },
          textAlign: "center",
          background: "radial-gradient(ellipse at 50% 0%, rgba(17,94,89,0.1), transparent 60%), radial-gradient(circle at 100% 100%, rgba(240,149,55,0.12), transparent 45%), #FFFFFF",
        }}
      >
        <Box aria-hidden sx={{ position: "absolute", width: 520, height: 520, borderRadius: "50%", border: "1px solid rgba(17,94,89,0.07)", left: -260, bottom: -300 }} />
        <Box aria-hidden sx={{ position: "absolute", width: 340, height: 340, borderRadius: "50%", border: "1px solid rgba(17,94,89,0.07)", left: -170, bottom: -210 }} />
        <Stack spacing={2.5} sx={{ position: "relative", maxWidth: 680, alignItems: "center" }}>
          <Box sx={{ animation: `${fadeUp} 600ms ease both`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
            <BrandLogo width={150} />
          </Box>
          <Box sx={{ position: "relative", width: 88, height: 88, my: 1 }}>
            {[0, 1].map((ring) => (
              <Box
                key={ring}
                aria-hidden
                sx={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: "2px solid rgba(17,94,89,0.35)",
                  animation: `${pulseRing} 2.6s ease-out ${ring * 1.3}s infinite`,
                  "@media (prefers-reduced-motion: reduce)": { animation: "none", opacity: 0 },
                }}
              />
            ))}
            <Box
              sx={{
                position: "relative",
                width: "100%",
                height: "100%",
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                color: "white",
                background: "linear-gradient(135deg, #1A7A72, #0B4642)",
                boxShadow: "0 18px 40px rgba(11,70,66,0.3)",
              }}
            >
              <Psychology sx={{ fontSize: 44 }} />
            </Box>
          </Box>
          <Eyebrow>Care check-in</Eyebrow>
          <Typography
            variant="h2"
            sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: { xs: "2rem", sm: "2.9rem" }, lineHeight: 1.1, letterSpacing: "-0.03em" }}
          >
            Take a moment to{" "}
            <Box component="span" sx={{ color: "primary.main" }}>check in with yourself</Box>
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 580, fontSize: { xs: 16, sm: 18 }, lineHeight: 1.7 }}>
            Answer a few short questions about how you have been feeling. Your responses will help you understand your symptoms and consider the right next step.
          </Typography>
          <Button
            variant="contained"
            size="large"
            endIcon={<ArrowForward />}
            onClick={() => setStarted(true)}
            sx={{
              minWidth: 240,
              minHeight: 56,
              mt: 1,
              borderRadius: 999,
              fontSize: 16,
              boxShadow: "0 16px 34px rgba(17,94,89,0.3)",
              transition: "transform 180ms ease, box-shadow 180ms ease",
              "& .MuiButton-endIcon": { transition: "transform 180ms ease" },
              "&:hover": { transform: "translateY(-2px)", boxShadow: "0 20px 40px rgba(17,94,89,0.36)" },
              "&:hover .MuiButton-endIcon": { transform: "translateX(4px)" },
            }}
          >
            Start check-in
          </Button>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: "text.secondary" }}>
            <Schedule sx={{ fontSize: 17 }} />
            <Typography variant="body2">Takes about 2 minutes</Typography>
          </Stack>
        </Stack>
      </Box>
    );
  }

  return (
    <ScreeningQuestionnaire />
  );
}

export function VirtualCarePage() {
  const router = useRouter();

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box sx={{ height: "100dvh", minHeight: 640, display: "flex", flexDirection: "column", bgcolor: "white" }}>
        <AppBar
          position="relative"
          color="inherit"
          elevation={0}
          sx={{ flexShrink: 0, borderBottom: "1px solid rgba(20,33,61,0.08)", bgcolor: "rgba(255,255,255,0.96)" }}
        >
          <Container maxWidth="xl">
            <Toolbar disableGutters sx={{ minHeight: { xs: 64, sm: 72 }, gap: 2 }}>
              <IconButton aria-label="Back to previous page" onClick={() => router.back()} sx={{ color: "primary.main" }}>
                <ArrowBack />
              </IconButton>
              <Box component={NextLink} href="/" sx={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
                <BrandLogo width={132} priority />
              </Box>
              <Button component={NextLink} href="/doctors" variant="outlined" startIcon={<PersonSearch />} sx={{ display: { xs: "none", sm: "inline-flex" }, borderRadius: 999 }}>
                Find a professional
              </Button>
            </Toolbar>
          </Container>
        </AppBar>
        <Box component="main" sx={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <VirtualCareAssistant />
        </Box>
      </Box>
    </ThemeProvider>
  );
}

const landingHeadingFont = "var(--font-heading), var(--font-body), Inter, sans-serif";

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(22px); }
  to { opacity: 1; transform: none; }
`;

const floatSlow = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-14px); }
`;

const sectionTitleSx = {
  fontFamily: landingHeadingFont,
  fontSize: { xs: "2rem", sm: "2.4rem", md: "2.85rem" },
  lineHeight: 1.12,
  fontWeight: 800,
  letterSpacing: "-0.025em",
} as const;

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center", alignSelf: "inherit" }}>
      <Box sx={{ width: 22, height: 2, borderRadius: 2, bgcolor: "secondary.main" }} />
      <Typography
        variant="overline"
        sx={{ color: light ? "#FFC27A" : "secondary.dark", fontWeight: 800, letterSpacing: 2, lineHeight: 1.6 }}
      >
        {children}
      </Typography>
    </Stack>
  );
}

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return (
    <Box
      ref={setNode}
      sx={{
        height: "100%",
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(26px)",
        transition: `opacity 700ms ease ${delay}ms, transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms`,
        "@media (prefers-reduced-motion: reduce)": { opacity: 1, transform: "none", transition: "none" },
      }}
    >
      {children}
    </Box>
  );
}

function LandingPage() {
  const heroEnter = (delay: number) => ({
    animation: `${fadeUp} 800ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms both`,
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  });

  return (
    <Box component="main" sx={{ overflowX: "hidden" }}>
      {/* Hero */}
      <Box
        component="section"
        sx={{
          minHeight: { xs: 620, md: 680 },
          display: "flex",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
          color: "white",
          backgroundColor: "#0B4642",
          backgroundImage: {
            xs: "linear-gradient(180deg, rgba(11, 70, 66, 0.9) 0%, rgba(11, 70, 66, 0.82) 55%, rgba(11, 70, 66, 0.95) 100%), url('/assets/landing1.png')",
            md: "linear-gradient(90deg, rgba(11, 70, 66, 0.98) 0%, rgba(17, 94, 89, 0.93) 36%, rgba(17, 94, 89, 0.5) 62%, rgba(17, 94, 89, 0.05) 100%), url('/assets/landing1.png')",
          },
          backgroundPosition: { xs: "66% center", md: "center" },
          backgroundSize: "cover",
          "&::before": {
            content: "''",
            position: "absolute",
            width: 520,
            height: 520,
            left: -180,
            bottom: -260,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(240,149,55,0.28), transparent 68%)",
            pointerEvents: "none",
          },
          "&::after": {
            content: "''",
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, transparent 62%, rgba(11, 70, 66, 0.45))",
            pointerEvents: "none",
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1, pt: { xs: 7, md: 8 }, pb: { xs: 13, md: 14 } }}>
          <Stack spacing={{ xs: 2.5, md: 3 }} sx={{ maxWidth: 660 }}>
            <Chip
              icon={<HealthAndSafety sx={{ color: "#F09537 !important" }} />}
              label="Private care. Real connection."
              sx={{
                ...heroEnter(0),
                alignSelf: "flex-start",
                height: 34,
                px: 0.5,
                bgcolor: "rgba(255,255,255,0.1)",
                color: "white",
                border: "1px solid rgba(255,255,255,0.22)",
                backdropFilter: "blur(10px)",
              }}
            />
            <Typography
              variant="h1"
              sx={{
                ...heroEnter(100),
                fontFamily: landingHeadingFont,
                fontSize: { xs: "2.6rem", sm: "3.4rem", md: "4.1rem" },
                lineHeight: 1.04,
                fontWeight: 800,
                letterSpacing: "-0.035em",
                textShadow: "0 2px 24px rgba(0,0,0,0.18)",
              }}
            >
              Mental healthcare that{" "}
              <Box
                component="span"
                sx={{
                  color: "#FFC27A",
                  backgroundImage: "linear-gradient(90deg, rgba(240,149,55,0.55), rgba(240,149,55,0.15))",
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "100% 0.16em",
                  backgroundPosition: "0 92%",
                }}
              >
                meets you where you are.
              </Box>
            </Typography>
            <Typography sx={{ ...heroEnter(200), maxWidth: 560, color: "rgba(255,255,255,0.86)", fontSize: { xs: 17, md: 19 }, lineHeight: 1.6 }}>
              Find a qualified therapist, counselor, psychologist, or psychiatrist and continue your care in one secure place.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ ...heroEnter(300), pt: 0.5 }}>
              <Button
                component={NextLink}
                href="/register"
                variant="contained"
                color="secondary"
                size="large"
                endIcon={<ArrowForward />}
                sx={{
                  px: 3.75,
                  minHeight: 54,
                  borderRadius: 999,
                  fontSize: 16,
                  boxShadow: "0 14px 32px rgba(240,149,55,0.38)",
                  transition: "transform 180ms ease, box-shadow 180ms ease",
                  "& .MuiButton-endIcon": { transition: "transform 180ms ease" },
                  "&:hover": { transform: "translateY(-2px)", boxShadow: "0 18px 38px rgba(240,149,55,0.48)" },
                  "&:hover .MuiButton-endIcon": { transform: "translateX(4px)" },
                }}
              >
                Get started
              </Button>
              <Button
                component={NextLink}
                href="/login"
                variant="outlined"
                size="large"
                startIcon={<Login />}
                sx={{
                  px: 3.5,
                  minHeight: 54,
                  borderRadius: 999,
                  fontSize: 16,
                  color: "white",
                  borderColor: "rgba(255,255,255,0.45)",
                  bgcolor: "rgba(255,255,255,0.06)",
                  backdropFilter: "blur(8px)",
                  "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.14)" },
                }}
              >
                Sign in
              </Button>
            </Stack>
            <Stack direction="row" useFlexGap spacing={1} sx={{ ...heroEnter(420), flexWrap: "wrap", pt: 1 }}>
              {["Verified professionals", "Flexible virtual sessions", "Secure follow-up"].map((item) => (
                <Stack
                  key={item}
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: "center", px: 1.5, py: 0.75, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)" }}
                >
                  <CheckCircle sx={{ fontSize: 17, color: "#F09537" }} />
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.9)", fontWeight: 650 }}>{item}</Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Container>
      </Box>

      {/* Highlights strip */}
      <Container maxWidth="lg" sx={{ mt: { xs: -12, md: -13 }, position: "relative", zIndex: 2 }}>
        <Paper
          elevation={0}
          sx={{
            ...heroEnter(500),
            borderRadius: 4,
            overflow: "hidden",
            bgcolor: "rgba(255,255,255,0.94)",
            backdropFilter: "blur(18px) saturate(160%)",
            border: "1px solid rgba(255,255,255,0.9)",
            boxShadow: "0 30px 70px rgba(11,70,66,0.16), 0 2px 6px rgba(20,33,61,0.05)",
          }}
        >
          <Grid container>
            {[
              { label: "Qualified care", value: "Verified", helper: "Professional profiles are reviewed before they appear.", icon: <Shield /> },
              { label: "Your choice", value: "4 care types", helper: "Therapy, counseling, psychology, and psychiatry.", icon: <Psychology /> },
              { label: "Wherever you are", value: "Virtual", helper: "Book and attend care from a comfortable place.", icon: <Videocam /> },
            ].map((item, index) => (
              <Grid
                size={{ xs: 12, md: 4 }}
                key={item.label}
                sx={{
                  borderTop: { xs: index ? "1px solid rgba(20,33,61,0.07)" : 0, md: 0 },
                  borderLeft: { md: index ? "1px solid rgba(20,33,61,0.07)" : 0 },
                }}
              >
                <Stack
                  direction="row"
                  spacing={2}
                  sx={{
                    p: { xs: 2.5, md: 3.25 },
                    height: "100%",
                    alignItems: "flex-start",
                    transition: "background-color 200ms ease",
                    "&:hover": { bgcolor: index === 1 ? "rgba(240,149,55,0.05)" : "rgba(17,94,89,0.04)" },
                    "&:hover .highlight-icon": { transform: "scale(1.08) rotate(-4deg)" },
                  }}
                >
                  <Box
                    className="highlight-icon"
                    sx={{
                      width: 52,
                      height: 52,
                      flexShrink: 0,
                      display: "grid",
                      placeItems: "center",
                      borderRadius: 3,
                      color: "white",
                      background: index === 1 ? "linear-gradient(135deg, #F6AE5F, #E07F1E)" : "linear-gradient(135deg, #1A7A72, #0B4642)",
                      boxShadow: index === 1 ? "0 12px 24px rgba(240,149,55,0.3)" : "0 12px 24px rgba(17,94,89,0.26)",
                      transition: "transform 220ms ease",
                    }}
                  >
                    {item.icon}
                  </Box>
                  <Stack spacing={0.4} sx={{ minWidth: 0 }}>
                    <Typography variant="overline" sx={{ color: "text.secondary", fontWeight: 800, letterSpacing: 1.4, lineHeight: 1.5 }}>{item.label}</Typography>
                    <Typography sx={{ fontFamily: landingHeadingFont, fontWeight: 800, fontSize: "1.45rem", lineHeight: 1.15, color: "text.primary", letterSpacing: "-0.01em" }}>
                      {item.value}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>{item.helper}</Typography>
                  </Stack>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Container>

      {/* Services */}
      <Box id="services" component="section" sx={{ py: { xs: 10, md: 14 }, scrollMarginTop: 80 }}>
        <Container maxWidth="lg">
          <Stack spacing={{ xs: 5, md: 7 }}>
            <Reveal>
              <Stack spacing={2} sx={{ maxWidth: 720, mx: "auto", textAlign: "center", alignItems: "center" }}>
                <Eyebrow>Care designed around you</Eyebrow>
                <Typography variant="h2" sx={sectionTitleSx}>Support for the moments that matter.</Typography>
                <Typography color="text.secondary" sx={{ fontSize: { xs: 16.5, md: 18 }, lineHeight: 1.75, maxWidth: 620 }}>
                  From your first conversation to ongoing follow-up, the platform keeps every step simple, connected, and private.
                </Typography>
              </Stack>
            </Reveal>
            <Grid container spacing={2.5}>
              {[
                [<Psychology key="therapy" />, "Therapy & counseling", "Talk with professionals who support anxiety, depression, trauma, relationships, and everyday wellbeing."],
                [<Videocam key="virtual" />, "Virtual appointments", "Meet your provider from home with flexible session options and a clear appointment schedule."],
                [<Forum key="followup" />, "Continuous support", "Keep care moving with secure messages, reminders, and clinician-shared summaries."],
                [<Shield key="privacy" />, "Private by design", "Role-based access keeps sensitive information visible only to the people involved in your care."],
              ].map(([icon, title, description], index) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={String(title)}>
                  <Reveal delay={index * 90}>
                    <Paper
                      elevation={0}
                      sx={{
                        position: "relative",
                        overflow: "hidden",
                        p: 3.5,
                        height: "100%",
                        borderRadius: 4,
                        bgcolor: "white",
                        border: "1px solid rgba(20,33,61,0.07)",
                        boxShadow: "0 1px 2px rgba(20,33,61,0.04)",
                        transition: "transform 240ms ease, box-shadow 240ms ease, border-color 240ms ease",
                        "&::before": {
                          content: "''",
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          height: 4,
                          background: "linear-gradient(90deg, #115E59, #F09537)",
                          transform: "scaleX(0)",
                          transformOrigin: "left",
                          transition: "transform 320ms ease",
                        },
                        "&:hover": {
                          transform: "translateY(-6px)",
                          borderColor: "rgba(17,94,89,0.18)",
                          boxShadow: "0 26px 50px rgba(11,70,66,0.12)",
                        },
                        "&:hover::before": { transform: "scaleX(1)" },
                        "&:hover .service-icon": { bgcolor: "primary.main", color: "white" },
                      }}
                    >
                      <Box
                        className="service-icon"
                        sx={{
                          width: 56,
                          height: 56,
                          display: "grid",
                          placeItems: "center",
                          borderRadius: 3,
                          bgcolor: "rgba(17,94,89,0.08)",
                          color: "primary.main",
                          mb: 3,
                          transition: "background-color 240ms ease, color 240ms ease",
                          "& svg": { fontSize: 28 },
                        }}
                      >
                        {icon}
                      </Box>
                      <Typography variant="h6" sx={{ fontFamily: landingHeadingFont, fontWeight: 750, fontSize: "1.15rem", letterSpacing: "-0.01em" }}>{title}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, lineHeight: 1.75, fontSize: 14.5 }}>{description}</Typography>
                    </Paper>
                  </Reveal>
                </Grid>
              ))}
            </Grid>
          </Stack>
        </Container>
      </Box>

      {/* Steps */}
      <Box component="section" sx={{ bgcolor: "white", py: { xs: 10, md: 14 }, borderTop: "1px solid rgba(20,33,61,0.05)", borderBottom: "1px solid rgba(20,33,61,0.05)" }}>
        <Container maxWidth="lg">
          <Grid container spacing={{ xs: 6, md: 10 }} sx={{ alignItems: "center" }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Reveal>
                <Stack spacing={2.25}>
                  <Eyebrow>Simple from the start</Eyebrow>
                  <Typography variant="h2" sx={sectionTitleSx}>The right care in three clear steps.</Typography>
                  <Typography color="text.secondary" sx={{ fontSize: { xs: 16.5, md: 18 }, lineHeight: 1.75 }}>
                    You stay in control of who you see, how you meet, and what happens next.
                  </Typography>
                  <Button
                    component={NextLink}
                    href="/register"
                    variant="contained"
                    size="large"
                    endIcon={<ArrowForward />}
                    sx={{
                      alignSelf: "flex-start",
                      mt: 1,
                      px: 3,
                      minHeight: 50,
                      borderRadius: 999,
                      boxShadow: "0 12px 26px rgba(17,94,89,0.24)",
                      "& .MuiButton-endIcon": { transition: "transform 180ms ease" },
                      "&:hover .MuiButton-endIcon": { transform: "translateX(4px)" },
                    }}
                  >
                    Create your account
                  </Button>
                </Stack>
              </Reveal>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Box sx={{ position: "relative" }}>
                <Box
                  aria-hidden
                  sx={{
                    position: "absolute",
                    left: { xs: 25, sm: 27 },
                    top: 40,
                    bottom: 40,
                    width: 2,
                    background: "linear-gradient(180deg, #115E59, rgba(240,149,55,0.9))",
                    opacity: 0.35,
                  }}
                />
                <Stack spacing={2.5}>
                  {[
                    ["01", "Tell us what you need", "Create a private account and choose the kind of support you are looking for."],
                    ["02", "Choose your professional", "Compare specialty, language, location, fee, and virtual availability."],
                    ["03", "Start and continue care", "Request a session, meet securely, and keep follow-up in one place."],
                  ].map(([step, title, description], index) => (
                    <Reveal key={step} delay={index * 120}>
                      <Stack
                        direction="row"
                        spacing={{ xs: 2, sm: 3 }}
                        sx={{
                          alignItems: "flex-start",
                          "&:hover .step-number": { bgcolor: "primary.main", color: "white", borderColor: "primary.main" },
                          "&:hover .step-card": { borderColor: "rgba(17,94,89,0.2)", boxShadow: "0 18px 40px rgba(11,70,66,0.1)", transform: "translateX(4px)" },
                        }}
                      >
                        <Box
                          className="step-number"
                          sx={{
                            position: "relative",
                            zIndex: 1,
                            flexShrink: 0,
                            width: { xs: 52, sm: 56 },
                            height: { xs: 52, sm: 56 },
                            display: "grid",
                            placeItems: "center",
                            borderRadius: "50%",
                            bgcolor: "white",
                            color: "primary.main",
                            border: "2px solid",
                            borderColor: index === 2 ? "secondary.main" : "primary.main",
                            fontFamily: landingHeadingFont,
                            fontWeight: 800,
                            fontSize: 17,
                            boxShadow: "0 0 0 6px white",
                            transition: "all 220ms ease",
                          }}
                        >
                          {step}
                        </Box>
                        <Box
                          className="step-card"
                          sx={{
                            flexGrow: 1,
                            p: { xs: 2.25, sm: 2.75 },
                            borderRadius: 3.5,
                            bgcolor: "#F7F9FA",
                            border: "1px solid rgba(20,33,61,0.06)",
                            transition: "all 240ms ease",
                          }}
                        >
                          <Typography variant="h6" sx={{ fontFamily: landingHeadingFont, fontWeight: 750, letterSpacing: "-0.01em" }}>{title}</Typography>
                          <Typography color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.65 }}>{description}</Typography>
                        </Box>
                      </Stack>
                    </Reveal>
                  ))}
                </Stack>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Call to action */}
      <Box id="virtual-care" component="section" sx={{ py: { xs: 9, md: 12 } }}>
        <Container maxWidth="lg">
          <Reveal>
            <Paper
              elevation={0}
              sx={{
                position: "relative",
                overflow: "hidden",
                color: "white",
                borderRadius: { xs: 4, md: 5 },
                p: { xs: 4, md: 7 },
                background: "linear-gradient(125deg, #0B4642 0%, #115E59 52%, #1B7D74 100%)",
                boxShadow: "0 34px 80px rgba(11,70,66,0.28)",
              }}
            >
              <Box
                aria-hidden
                sx={{
                  position: "absolute",
                  width: 340,
                  height: 340,
                  borderRadius: "50%",
                  right: -90,
                  top: -150,
                  background: "radial-gradient(circle, rgba(240,149,55,0.35), rgba(240,149,55,0) 70%)",
                  animation: `${floatSlow} 9s ease-in-out infinite`,
                  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                }}
              />
              <Box aria-hidden sx={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.09)", left: -160, bottom: -260 }} />
              <Box aria-hidden sx={{ position: "absolute", width: 260, height: 260, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.08)", left: -80, bottom: -180 }} />
              <Grid container spacing={{ xs: 2, md: 6 }} sx={{ position: "relative", alignItems: "center" }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Stack spacing={2}>
                    <Eyebrow light>Ready when you are</Eyebrow>
                    <Typography variant="h3" sx={{ ...sectionTitleSx, color: "white", fontSize: { xs: "2rem", md: "2.7rem" } }}>
                      Take the first step toward feeling better.
                    </Typography>
                    <Typography sx={{ maxWidth: 560, color: "rgba(255,255,255,0.8)", fontSize: { xs: 16.5, md: 18 }, lineHeight: 1.7 }}>
                      Create your account, explore verified professionals, and choose care that fits your life.
                    </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ pt: 1.5 }}>
                    <Button
                      component={NextLink}
                      href="/register"
                      variant="contained"
                      color="secondary"
                      size="large"
                      endIcon={<ArrowForward />}
                      sx={{
                        minHeight: 54,
                        borderRadius: 999,
                        fontSize: 16,
                        boxShadow: "0 14px 30px rgba(240,149,55,0.35)",
                        transition: "transform 180ms ease, box-shadow 180ms ease",
                        "&:hover": { transform: "translateY(-2px)", boxShadow: "0 18px 36px rgba(240,149,55,0.45)" },
                      }}
                    >
                      Find a professional
                    </Button>
                    <Button
                      component={NextLink}
                      href="/login"
                      variant="outlined"
                      size="large"
                      sx={{
                        minHeight: 54,
                        borderRadius: 999,
                        fontSize: 16,
                        color: "white",
                        borderColor: "rgba(255,255,255,0.4)",
                        "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.1)" },
                      }}
                    >
                      I already have an account
                    </Button>
                  </Stack>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Box
                    sx={{
                      position: "relative",
                      mx: "auto",
                      my: { md: -3 },
                      width: { xs: "78%", sm: 300, md: "100%" },
                      maxWidth: 360,
                      aspectRatio: "727 / 904",
                      "&::before": {
                        content: "''",
                        position: "absolute",
                        inset: "12% 6%",
                        borderRadius: "50%",
                        background: "radial-gradient(circle, rgba(74,222,128,0.22), rgba(74,222,128,0) 70%)",
                        filter: "blur(10px)",
                      },
                    }}
                  >
                    <Image
                      src="/assets/kenya-network.svg"
                      alt="Network map of Kenya showing connected care locations"
                      fill
                      unoptimized
                      sizes="(max-width: 900px) 300px, 360px"
                      style={{ objectFit: "contain", filter: "drop-shadow(0 18px 40px rgba(0,0,0,0.25))" }}
                    />
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Reveal>
        </Container>
      </Box>

      {/* Footer */}
      <Box component="footer" sx={{ bgcolor: "#0B4642", color: "white", py: { xs: 4, md: 5 } }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2.5} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1.5, sm: 2 }} sx={{ alignItems: { sm: "center" } }}>
              <Box sx={{ display: "flex", alignSelf: "flex-start", bgcolor: "white", borderRadius: 2, px: 1, py: 0.5 }}>
                <BrandLogo width={140} />
              </Box>
              <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)" }}>Secure mental healthcare, wherever you are.</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.55)" }}>© {new Date().getFullYear()}. Your care, connected.</Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

function getTimeBasedGreetingText(user: AuthUser) {
  let hour = new Date().getHours();

  try {
    const formattedHour = new Intl.DateTimeFormat("en", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: user.time_zone,
    }).format(new Date());
    hour = Number(formattedHour);
  } catch {
    hour = new Date().getHours();
  }

  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function GreetingTypography({ user, variant = "h3" }: { user: AuthUser; variant?: "h3" | "h4" }) {
  return (
    <Typography variant={variant} sx={{ color: "white", overflowWrap: "anywhere" }}>
      <Box component="span" sx={{ color: "secondary.main" }}>
        {getTimeBasedGreetingText(user)}
      </Box>{" "}
      {user.full_name}
    </Typography>
  );
}

function formatDisplayDate(value?: string | null) {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

function formatDisplayDateTime(value?: string | null) {
  if (!value) return "Time to be agreed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function appointmentStatusLabel(status: BackendAppointmentStatus): AppointmentStatus {
  const labels: Record<BackendAppointmentStatus, AppointmentStatus> = {
    pending_payment: "Requested",
    confirmed: "Accepted",
    in_progress: "In progress",
    completed: "Completed",
    cancelled_by_client: "Cancelled",
    cancelled_by_professional: "Cancelled",
    declined: "Declined",
    no_show: "No show",
  };

  return labels[status];
}

function backendAppointmentToAppointment(appointment: BackendAppointment): Appointment {
  return {
    id: appointment.id,
    patient: appointment.client.name,
    professional: appointment.professional.name,
    mode: appointment.session_mode === "physical" ? "Physical" : "Virtual",
    time: formatDisplayDateTime(appointment.starts_at),
    status: appointmentStatusLabel(appointment.status),
    reason: appointment.client_reason || "Service request",
    declineReason: appointment.cancellation_reason,
    meetingUrl: appointment.meeting_url,
    feeCents: appointment.fee_cents,
    currency: appointment.currency,
    paymentStatus: appointment.payment_status,
  };
}

function formatRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatFee(cents?: number, currency = "KES") {
  if (typeof cents !== "number") return "Not provided";
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function isApprovedProfessional(user: AuthUser) {
  if (user.role !== "professional") return true;

  const verificationStatus = user.professional_profile?.verification_status ?? user.status;
  return ["approved", "verified", "active"].includes(verificationStatus);
}

function initialsForName(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function sessionModeForProfile(profile: ProfessionalProfile): SessionMode {
  if (profile.virtual_fee_cents > 0 && profile.physical_fee_cents > 0) return "Hybrid";
  if (profile.physical_fee_cents > 0) return "Physical";
  return "Virtual";
}

function professionalProfileToCard(profile: ProfessionalProfile): Professional {
  const specialty = profile.specialties?.[0]?.name ?? formatRole(profile.professional_type);

  return {
    id: profile.id,
    name: profile.name,
    title: profile.headline || formatRole(profile.professional_type),
    specialty,
    languages: profile.languages?.length ? profile.languages : ["Not provided"],
    location: profile.location || "Online",
    fee: formatFee(profile.virtual_fee_cents || profile.physical_fee_cents, profile.currency),
    rating: profile.rating_count > 0 ? profile.rating_average.toFixed(1) : "New",
    sessionMode: sessionModeForProfile(profile),
    nextSlots: [profile.accepting_clients ? "Available" : "Not available"],
    initials: initialsForName(profile.name) || "DR",
    acceptingClients: profile.accepting_clients,
  };
}

function ProfileField({ icon, label, value }: { icon: ReactNode; label: string; value?: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", minWidth: 0 }}>
      <Avatar sx={{ width: 34, height: 34, bgcolor: "rgba(17, 94, 89, 0.1)", color: "primary.main" }}>{icon}</Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 750, overflowWrap: "anywhere" }}>{value || "Not provided"}</Typography>
      </Box>
    </Stack>
  );
}

export function UserProfileDialog({
  open,
  user,
  onClose,
  onDoctorAvailabilityChange,
}: {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onDoctorAvailabilityChange: (available: boolean) => Promise<void>;
}) {
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  if (!user) return null;

  const professionalProfile = user.professional_profile;
  const clientProfile = user.client_profile;

  async function handleDoctorAvailabilityChange(available: boolean) {
    setAvailabilitySaving(true);
    setAvailabilityError(null);

    try {
      await onDoctorAvailabilityChange(available);
    } catch (error) {
      setAvailabilityError(formatApiError(error));
    } finally {
      setAvailabilitySaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" sx={{ position: "absolute", top: 8, right: 8, zIndex: 2 }}>
        <IconButton aria-label="Close profile dialog" onClick={onClose}>
          <Close />
        </IconButton>
      </Stack>
      <DialogContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
        <Stack spacing={3}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { xs: "flex-start", sm: "center" }, pr: 5 }}>
            <Avatar sx={{ width: 64, height: 64, bgcolor: "primary.main" }}>
              {roleIcons[user.role === "organization_admin" ? "organization" : (user.role as RoleKey)] ?? <AccountCircle />}
            </Avatar>
            <Box>
              <GreetingTypography user={user} variant="h4" />
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {formatRole(user.role)} profile
              </Typography>
            </Box>
          </Stack>

          <Divider />

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<AccountCircle />} label="Full name" value={user.full_name} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<Email />} label="Email address" value={user.email} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<Phone />} label="Phone number" value={user.phone_number} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<CalendarMonth />} label="Date of birth" value={formatDisplayDate(user.date_of_birth)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<Badge />} label="Account status" value={formatRole(user.status)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<Language />} label="Locale and time zone" value={`${user.locale.toUpperCase()} · ${user.time_zone}`} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<CheckCircle />} label="Email verification" value={user.email_verified ? "Verified" : "Not verified"} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <ProfileField icon={<CalendarMonth />} label="Member since" value={formatDisplayDate(user.created_at)} />
            </Grid>
          </Grid>

          {professionalProfile ? (
            <>
              <Divider />
              <Box>
                <Typography variant="h5" sx={{ mb: 2 }}>
                  Doctor information
                </Typography>
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12 }}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: { xs: 2, sm: 2.5 },
                        border: "1px solid",
                        borderColor: professionalProfile.accepting_clients ? "rgba(17, 94, 89, 0.25)" : "rgba(100, 116, 139, 0.24)",
                        bgcolor: professionalProfile.accepting_clients ? "rgba(17, 94, 89, 0.065)" : "rgba(100, 116, 139, 0.07)",
                        transition: "background-color 180ms ease, border-color 180ms ease",
                      }}
                    >
                      <Stack spacing={2}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                          <Avatar
                            sx={{
                              width: 44,
                              height: 44,
                              bgcolor: professionalProfile.accepting_clients ? "primary.main" : "rgba(100, 116, 139, 0.14)",
                              color: professionalProfile.accepting_clients ? "white" : "text.secondary",
                            }}
                          >
                            <Schedule />
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { xs: "flex-start", sm: "center" } }}>
                              <Typography sx={{ fontWeight: 850 }}>New client availability</Typography>
                              <Chip
                                size="small"
                                color={professionalProfile.accepting_clients ? "success" : "default"}
                                label={professionalProfile.accepting_clients ? "Accepting requests" : "Availability muted"}
                                sx={{ fontWeight: 750 }}
                              />
                            </Stack>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.45, lineHeight: 1.55 }}>
                              {professionalProfile.accepting_clients
                                ? "Your profile is visible to clients and open to new service requests."
                                : "Your profile is hidden from client discovery and new service requests are paused."}
                            </Typography>
                          </Box>
                          {availabilitySaving ? (
                            <CircularProgress size={26} aria-label="Saving availability" />
                          ) : (
                            <Switch
                              checked={professionalProfile.accepting_clients}
                              onChange={(_, checked) => handleDoctorAvailabilityChange(checked)}
                              color="success"
                              inputProps={{
                                "aria-label": professionalProfile.accepting_clients ? "Mute availability" : "Unmute availability",
                              }}
                            />
                          )}
                        </Stack>
                        {availabilityError ? <Alert severity="error">{availabilityError}</Alert> : null}
                        <Typography variant="caption" color="text.secondary" sx={{ pl: { sm: 7.5 } }}>
                          Muting availability does not cancel confirmed appointments or remove your completed session history.
                        </Typography>
                      </Stack>
                    </Paper>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Psychology />} label="Professional type" value={formatRole(professionalProfile.professional_type)} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Badge />} label="License number" value={professionalProfile.license_number} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<CheckCircle />} label="Verification status" value={formatRole(professionalProfile.verification_status)} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<LocationOn />} label="Location" value={professionalProfile.location} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <ProfileField icon={<Badge />} label="Professional headline" value={professionalProfile.headline} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <ProfileField icon={<AccountCircle />} label="Bio" value={professionalProfile.bio} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Language />} label="Languages" value={professionalProfile.languages?.join(", ")} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Schedule />} label="Session duration" value={`${professionalProfile.session_duration_minutes} minutes`} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <ProfileField icon={<Badge />} label="Years experience" value={`${professionalProfile.years_experience} years`} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <ProfileField icon={<Paid />} label="Virtual fee" value={formatFee(professionalProfile.virtual_fee_cents, professionalProfile.currency)} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <ProfileField icon={<Paid />} label="Physical fee" value={formatFee(professionalProfile.physical_fee_cents, professionalProfile.currency)} />
                  </Grid>
                </Grid>
              </Box>
            </>
          ) : null}

          {clientProfile ? (
            <>
              <Divider />
              <Box>
                <Typography variant="h5" sx={{ mb: 2 }}>
                  Client information
                </Typography>
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<LocationOn />} label="Location" value={clientProfile.location} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Phone />} label="Emergency contact" value={clientProfile.emergency_contact_phone} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<AccountCircle />} label="Emergency contact name" value={clientProfile.emergency_contact_name} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ProfileField icon={<Groups />} label="Emergency relationship" value={clientProfile.emergency_contact_relationship} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <ProfileField icon={<AccountCircle />} label="Bio" value={clientProfile.bio} />
                  </Grid>
                </Grid>
              </Box>
            </>
          ) : null}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

function DashboardGreetingCard({
  user,
  eyebrow,
  subtitle,
  icon,
  highlights,
}: {
  user: AuthUser;
  eyebrow: string;
  subtitle: string;
  icon: ReactNode;
  highlights: Array<{ label: string; value: string }>;
}) {
  return (
    <Paper
      sx={{
        p: { xs: 2.5, md: 3.25 },
        overflow: "hidden",
        color: "white",
        bgcolor: "#115E59",
        background:
          "radial-gradient(circle at 84% 8%, rgba(240,149,55,0.22), transparent 24%), linear-gradient(112deg, #115E59 0%, #0B4642 68%, #14213D 112%)",
        position: "relative",
        borderRadius: 3,
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 22px 52px rgba(17,94,89,0.2)",
        "&::after": {
          content: "''",
          position: "absolute",
          width: 260,
          height: 260,
          borderRadius: "50%",
          bgcolor: "rgba(240,149,55,0.12)",
          right: -80,
          top: -130,
        },
      }}
    >
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ position: "relative", zIndex: 1, alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar sx={{ width: 60, height: 60, bgcolor: "secondary.main", color: "white", border: "1px solid rgba(255,255,255,0.26)", boxShadow: "0 10px 24px rgba(0,0,0,0.15)" }}>
            {icon}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" sx={{ color: "rgba(255,255,255,0.62)", fontWeight: 800, letterSpacing: 1.3 }}>
              {eyebrow}
            </Typography>
            <GreetingTypography user={user} variant="h4" />
            <Typography sx={{ color: "rgba(255,255,255,0.72)", mt: 0.5 }}>
              {subtitle}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1.25} useFlexGap sx={{ flexWrap: "wrap" }}>
          {highlights.map((highlight, index) => (
            <Paper key={highlight.label} sx={{ minWidth: 136, px: 2, py: 1.45, borderRadius: 2, bgcolor: index === 0 ? "rgba(240,149,55,0.16)" : "rgba(255,255,255,0.1)", color: "white", border: index === 0 ? "1px solid rgba(240,149,55,0.28)" : "1px solid rgba(255,255,255,0.14)", boxShadow: "none", backdropFilter: "blur(8px)" }}>
              <Typography variant="h5" sx={{ color: "white" }}>{highlight.value}</Typography>
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.66)" }}>{highlight.label}</Typography>
            </Paper>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

type DashboardTone = "teal" | "amber" | "blue" | "violet";

const dashboardTones: Record<DashboardTone, { main: string; soft: string; glow: string }> = {
  teal: { main: "#0F766E", soft: "#DDF5F1", glow: "rgba(15,118,110,0.13)" },
  amber: { main: "#C66A12", soft: "#FFF0D9", glow: "rgba(240,149,55,0.16)" },
  blue: { main: "#2563A9", soft: "#E8F1FC", glow: "rgba(37,99,169,0.13)" },
  violet: { main: "#7353A6", soft: "#F0EAF9", glow: "rgba(115,83,166,0.13)" },
};

function DashboardOverviewMetric({
  icon,
  label,
  value,
  helper,
  tone = "teal",
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
  tone?: DashboardTone;
}) {
  const colors = dashboardTones[tone];

  return (
    <Paper
      sx={{
        height: "100%",
        p: 2.35,
        position: "relative",
        overflow: "hidden",
        border: "1px solid rgba(20,33,61,0.07)",
        background: `linear-gradient(145deg, #FFFFFF 58%, ${colors.soft} 145%)`,
        boxShadow: "0 12px 32px rgba(20,33,61,0.065)",
        transition: "transform 180ms ease, box-shadow 180ms ease",
        "&::after": {
          content: "''",
          position: "absolute",
          width: 90,
          height: 90,
          borderRadius: "50%",
          bgcolor: colors.glow,
          right: -34,
          top: -38,
        },
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 18px 38px rgba(20,33,61,0.1)",
        },
      }}
    >
      <Stack direction="row" spacing={1.75} sx={{ position: "relative", zIndex: 1, alignItems: "flex-start" }}>
        <Avatar sx={{ width: 46, height: 46, bgcolor: colors.soft, color: colors.main }}>
          {icon}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>{label}</Typography>
          <Typography variant="h5" sx={{ mt: 0.25, color: "text.primary" }}>{value}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.45 }}>{helper}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function DashboardInsightsCard({
  title,
  helper,
  items,
}: {
  title: string;
  helper: string;
  items: Array<{ label: string; value: string; helper: string; progress: number; tone: DashboardTone }>;
}) {
  return (
    <Paper
      sx={{
        p: { xs: 2.5, md: 3 },
        color: "white",
        overflow: "hidden",
        background: "linear-gradient(125deg, #14213D 0%, #173B4B 54%, #115E59 115%)",
        boxShadow: "0 18px 42px rgba(20,33,61,0.16)",
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <AutoAwesome sx={{ color: "secondary.main", fontSize: 21 }} />
              <Typography variant="h5" sx={{ color: "white" }}>{title}</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.66)", mt: 0.5 }}>{helper}</Typography>
          </Box>
          <Chip
            label="Live insights"
            size="small"
            sx={{ alignSelf: { xs: "flex-start", sm: "center" }, bgcolor: "rgba(240,149,55,0.16)", color: "#FFD49D", border: "1px solid rgba(240,149,55,0.3)" }}
          />
        </Stack>

        <Grid container spacing={1.5}>
          {items.map((item) => {
            const colors = dashboardTones[item.tone];
            const progress = Math.max(0, Math.min(100, item.progress));

            return (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={item.label}>
                <Box sx={{ height: "100%", p: 1.75, borderRadius: 2, bgcolor: "rgba(255,255,255,0.075)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Stack spacing={1.15}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", gap: 1 }}>
                      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)", fontWeight: 700 }}>{item.label}</Typography>
                      <Typography sx={{ color: "white", fontWeight: 850 }}>{item.value}</Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{ height: 6, borderRadius: 99, bgcolor: "rgba(255,255,255,0.11)", "& .MuiLinearProgress-bar": { bgcolor: colors.main, borderRadius: 99 } }}
                    />
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.56)", lineHeight: 1.45 }}>{item.helper}</Typography>
                  </Stack>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Stack>
    </Paper>
  );
}

function DoctorGreetingCard({ user, requestedAppointmentCount }: { user: AuthUser; requestedAppointmentCount: number }) {
  const profile = user.professional_profile;

  return (
    <DashboardGreetingCard
      user={user}
      eyebrow="Clinical overview"
      subtitle="Review requests, prepare sessions, and keep client care moving."
      icon={<Psychology fontSize="large" />}
      highlights={[
        { value: requestedAppointmentCount.toString(), label: "Active requests" },
        { value: profile?.accepting_clients ? "Available" : "Offline", label: "Booking status" },
      ]}
    />
  );
}

function AdminGreetingCard({ user }: { user: AuthUser }) {
  return (
    <DashboardGreetingCard
      user={user}
      eyebrow="Platform overview"
      subtitle="Monitor professional verification, user safety, and healthcare operations."
      icon={<AdminPanelSettings fontSize="large" />}
      highlights={[
        { value: user.role === "super_admin" ? "Super admin" : "Admin", label: "Access level" },
        { value: formatRole(user.status), label: "Account status" },
      ]}
    />
  );
}

type PatientAppointmentTab = "scheduled" | "pending" | "history";


const patientHeadingFont = "var(--font-heading), var(--font-body), Inter, sans-serif";

const patientCardSx = {
  borderRadius: 3,
  border: "1px solid rgba(20,33,61,0.07)",
  boxShadow: "0 1px 2px rgba(20,33,61,0.04), 0 8px 24px rgba(20,33,61,0.04)",
} as const;

function appointmentDateParts(value?: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;

  return {
    month: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
    day: new Intl.DateTimeFormat("en", { day: "numeric" }).format(date),
    weekday: new Intl.DateTimeFormat("en", { weekday: "long" }).format(date),
    time: new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(date),
    full: new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(date),
  };
}

function appointmentSpecialty(appointment: BackendAppointment) {
  return appointment.professional.specialties?.[0]?.name ?? formatRole(appointment.professional.professional_type);
}

function patientStatus(appointment: BackendAppointment, now: number): { label: string; color: string; bg: string } {
  if (appointment.status === "confirmed" && sessionJoinState(appointment, now) === "closed") {
    return { label: "Not attended", color: "#B42318", bg: "#FDECEA" };
  }
  const paid = appointment.payment_status === "paid" || appointment.fee_cents === 0;

  switch (appointment.status) {
    case "pending_payment":
      return paid
        ? { label: "Awaiting doctor", color: "#2563A9", bg: "#E8F1FC" }
        : { label: "Payment due", color: "#B45309", bg: "#FFF0D9" };
    case "confirmed":
      return { label: "Confirmed", color: "#0F766E", bg: "#DDF5F1" };
    case "in_progress":
      return { label: "In progress", color: "#0F766E", bg: "#DDF5F1" };
    case "completed":
      return { label: "Completed", color: "#475569", bg: "#EEF2F6" };
    case "declined":
      return { label: "Declined", color: "#B42318", bg: "#FDECEA" };
    case "no_show":
      return { label: "Missed", color: "#B42318", bg: "#FDECEA" };
    default:
      return { label: "Cancelled", color: "#64748B", bg: "#EEF2F6" };
  }
}

function needsPayment(appointment: BackendAppointment) {
  return appointment.status === "pending_payment" && appointment.payment_status !== "paid" && appointment.fee_cents > 0;
}

function PatientSectionHeader({ title, helper, action }: { title: string; helper?: string; action?: ReactNode }) {
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
      <Box>
        <Typography component="h2" sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: { xs: "1.2rem", md: "1.3rem" }, letterSpacing: "-0.01em" }}>
          {title}
        </Typography>
        {helper ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{helper}</Typography> : null}
      </Box>
      {action}
    </Stack>
  );
}

function PatientStatTile({
  icon,
  label,
  value,
  helper,
  tone,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
  tone: DashboardTone;
  onClick?: () => void;
}) {
  const colors = dashboardTones[tone];

  return (
    <Paper
      component={onClick ? "button" : "div"}
      onClick={onClick}
      sx={{
        ...patientCardSx,
        width: "100%",
        height: "100%",
        p: 2.25,
        textAlign: "left",
        font: "inherit",
        cursor: onClick ? "pointer" : "default",
        transition: "border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease",
        "&:hover": onClick ? { borderColor: colors.main, transform: "translateY(-2px)", boxShadow: `0 12px 28px ${colors.glow}` } : undefined,
        "&:focus-visible": { outline: `2px solid ${colors.main}`, outlineOffset: 2 },
      }}
    >
      <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1.25, sm: 1.75 }} sx={{ alignItems: { xs: "flex-start", sm: "center" } }}>
        <Box sx={{ width: 46, height: 46, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: colors.soft, color: colors.main, flexShrink: 0 }}>
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: patientHeadingFont, fontSize: 26, fontWeight: 800, lineHeight: 1.1, color: "text.primary" }}>{value}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700, color: "text.primary" }}>{label}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.4 }}>{helper}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function PatientAppointmentRow({ appointment, now, onPay }: { appointment: BackendAppointment; now: number; onPay: (appointment: BackendAppointment) => void }) {
  const parts = appointmentDateParts(appointment.starts_at);
  const status = patientStatus(appointment, now);
  const joinState = sessionJoinState(appointment, now);
  const mode = appointment.session_mode === "physical" ? "In person" : "Virtual";
  const duration = formatMeetingDuration(appointment.meeting?.duration_seconds);

  return (
    <Stack
      direction="row"
      spacing={{ xs: 1.5, sm: 2 }}
      sx={{
        alignItems: "center",
        px: { xs: 1.5, sm: 2 },
        py: 1.5,
        borderRadius: 2,
        transition: "background-color 140ms ease",
        "&:hover": { bgcolor: "rgba(17,94,89,0.035)" },
      }}
    >
      <Box sx={{ width: 54, flexShrink: 0, textAlign: "center", py: 0.75, borderRadius: 2, bgcolor: "#F3F6F7", border: "1px solid rgba(20,33,61,0.06)" }}>
        <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: "secondary.dark", lineHeight: 1.2 }}>
          {parts?.month ?? "TBA"}
        </Typography>
        <Typography sx={{ fontFamily: patientHeadingFont, fontSize: 20, fontWeight: 800, lineHeight: 1.15, color: "text.primary" }}>
          {parts?.day ?? "–"}
        </Typography>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 750 }} noWrap>{appointment.professional.name}</Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{appointmentSpecialty(appointment)} · </Box>
          {parts ? `${parts.weekday.slice(0, 3)} ${parts.time}` : "Time to be agreed"} · {mode}
        </Typography>
        {duration ? (
          <Typography variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "primary.main", fontWeight: 700 }}>
            <Schedule sx={{ fontSize: 14 }} /> Session lasted {duration}
          </Typography>
        ) : null}
        {appointment.status === "declined" && appointment.cancellation_reason ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }} noWrap>
            Reason: {appointment.cancellation_reason}
          </Typography>
        ) : null}
      </Box>

      <Box
        component="span"
        sx={{ display: { xs: "none", sm: "inline-flex" }, px: 1.25, py: 0.4, borderRadius: 999, fontSize: 12.5, fontWeight: 750, color: status.color, bgcolor: status.bg, whiteSpace: "nowrap" }}
      >
        {status.label}
      </Box>

      <Box sx={{ width: { xs: "auto", sm: 112 }, display: "flex", justifyContent: "flex-end", flexShrink: 0 }}>
        {needsPayment(appointment) ? (
          <Button size="small" variant="contained" color="secondary" startIcon={<Paid />} onClick={() => onPay(appointment)} sx={{ borderRadius: 999, color: "white", whiteSpace: "nowrap" }}>
            Pay now
          </Button>
        ) : joinState === "open" ? (
          <Button size="small" variant="contained" startIcon={<Videocam />} component={NextLink} href={sessionRoomHref(appointment.id)} sx={{ borderRadius: 999, whiteSpace: "nowrap" }}>
            Join
          </Button>
        ) : joinState === "early" ? (
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: "right", lineHeight: 1.3 }}>
            Room opens
            <br />
            10 min before
          </Typography>
        ) : (
          <Box component="span" sx={{ display: { xs: "inline-flex", sm: "none" }, px: 1, py: 0.3, borderRadius: 999, fontSize: 12, fontWeight: 750, color: status.color, bgcolor: status.bg, whiteSpace: "nowrap" }}>
            {status.label}
          </Box>
        )}
      </Box>
    </Stack>
  );
}

function ClientDashboard({
  user,
  accessToken,
  onOpenVirtualCare,
  onOpenProfile,
}: {
  user: AuthUser;
  accessToken: string;
  onOpenVirtualCare: () => void;
  onOpenProfile: () => void;
}) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const [availableDoctors, setAvailableDoctors] = useState<Professional[]>([]);
  const [doctorLoadStatus, setDoctorLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [doctorLoadError, setDoctorLoadError] = useState<string | null>(null);
  const [appointmentRecords, setAppointmentRecords] = useState<BackendAppointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [requestingDoctorId, setRequestingDoctorId] = useState<string | null>(null);
  const [requestConfirmationDoctor, setRequestConfirmationDoctor] = useState<Professional | null>(null);
  const [paymentAppointment, setPaymentAppointment] = useState<BackendAppointment | null>(null);
  const [paymentInitializing, setPaymentInitializing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [ratingAppointment, setRatingAppointment] = useState<BackendAppointment | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);
  const [showAllDoctors, setShowAllDoctors] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState("All specialties");
  const [appointmentTab, setAppointmentTab] = useState<PatientAppointmentTab>("scheduled");
  const [showAllAppointments, setShowAllAppointments] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [requestedStartsAt, setRequestedStartsAt] = useState("");
  const [requestDialogError, setRequestDialogError] = useState<string | null>(null);

  // Re-evaluate join buttons as session rooms open and close.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAvailableDoctors() {
      setDoctorLoadStatus("loading");
      setDoctorLoadError(null);

      try {
        const profiles = await professionalApi.list();
        if (!active) return;
        setAvailableDoctors(profiles.map(professionalProfileToCard).filter((doctor) => doctor.acceptingClients));
        setDoctorLoadStatus("ready");
      } catch (error) {
        if (!active) return;
        setDoctorLoadError(formatApiError(error));
        setDoctorLoadStatus("error");
      }
    }

    loadAvailableDoctors();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setAppointmentLoadStatus("loading");
      setAppointmentLoadError(null);

      try {
        const records = await appointmentApi.list(accessToken);
        if (!active) return;
        setAppointmentRecords(records);
        setRatingAppointment(records.find((appointment) => appointment.status === "completed" && !appointment.review) ?? null);
        setAppointmentLoadStatus("ready");
      } catch (error) {
        if (!active) return;
        setAppointmentLoadError(formatApiError(error));
        setAppointmentLoadStatus("error");
      }
    }

    loadAppointments();

    return () => {
      active = false;
    };
  }, [accessToken]);

  function openRequestDialog(professional: Professional) {
    // Default to the next full hour, one day from now.
    const suggested = new Date(Date.now() + 24 * 60 * 60 * 1000);
    suggested.setMinutes(0, 0, 0);
    setRequestMessage(null);
    setRequestDialogError(null);
    setRequestedStartsAt(toLocalInputValue(suggested));
    setRequestConfirmationDoctor(professional);
  }

  async function handleRequestDoctor(professional: Professional) {
    const startsAt = requestedStartsAt ? new Date(requestedStartsAt) : null;
    if (!startsAt || Number.isNaN(startsAt.getTime())) {
      setRequestDialogError("Please choose a date and time for your session.");
      return null;
    }
    if (startsAt.getTime() < Date.now() + MIN_BOOKING_NOTICE_MS) {
      setRequestDialogError("Sessions must be booked at least 12 hours in advance. Please choose a later time.");
      return null;
    }

    setRequestingDoctorId(professional.id);
    setRequestMessage(null);
    setRequestDialogError(null);
    setAppointmentLoadError(null);

    try {
      const appointment = await appointmentApi.create(accessToken, {
        professional_profile_id: professional.id,
        starts_at: startsAt.toISOString(),
        session_mode: professional.sessionMode === "Physical" ? "physical" : "virtual",
        client_reason: `Service request for ${professional.name}`,
      });
      const records = await appointmentApi.list(accessToken);
      setAppointmentRecords(records);
      setAppointmentLoadStatus("ready");
      setRequestMessage(`Request created for ${professional.name}. Complete payment so the doctor can accept it.`);
      return appointment;
    } catch (error) {
      setRequestDialogError(formatApiError(error));
      return null;
    } finally {
      setRequestingDoctorId(null);
    }
  }

  async function handlePaystackPayment(appointment: BackendAppointment) {
    setPaymentInitializing(true);
    setPaymentError(null);

    try {
      const payment = await paymentApi.initializePaystack(accessToken, appointment.id);
      if (!payment.authorization_url) throw new Error("Paystack did not return a checkout link.");
      window.location.assign(payment.authorization_url);
    } catch (error) {
      setPaymentError(error instanceof Error && error.message.includes("checkout link") ? error.message : formatApiError(error));
      setPaymentInitializing(false);
    }
  }

  async function handleSubmitRating(rating: number, comment: string) {
    if (!ratingAppointment) return;
    setSubmittingRating(true);
    setRatingError(null);

    try {
      await reviewApi.create(accessToken, {
        appointment_id: ratingAppointment.id,
        review: { rating, ...(comment ? { comment } : {}) },
      });
      setRatingAppointment(null);
      const records = await appointmentApi.list(accessToken);
      setAppointmentRecords(records);
    } catch (error) {
      setRatingError(formatApiError(error));
    } finally {
      setSubmittingRating(false);
    }
  }

  const byStartAsc = (a: BackendAppointment, b: BackendAppointment) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
  const isUpcoming = (item: BackendAppointment) => new Date(item.ends_at || item.starts_at).getTime() >= now;
  // Upcoming sessions first (soonest at the top), then older ones (most recent first).
  const byUpcomingFirst = (a: BackendAppointment, b: BackendAppointment) => {
    const aUpcoming = isUpcoming(a);
    if (aUpcoming !== isUpcoming(b)) return aUpcoming ? -1 : 1;
    return aUpcoming ? byStartAsc(a, b) : byStartAsc(b, a);
  };
  // A confirmed session whose room has closed is over, so it belongs in history.
  const isScheduled = (item: BackendAppointment) =>
    item.status === "in_progress" || (item.status === "confirmed" && sessionJoinState(item, now) !== "closed");
  const scheduledRecords = appointmentRecords.filter(isScheduled).sort(byUpcomingFirst);
  const pendingRecords = appointmentRecords.filter((item) => item.status === "pending_payment").sort(byUpcomingFirst);
  const historyRecords = appointmentRecords
    .filter((item) => item.status !== "pending_payment" && !isScheduled(item))
    .sort((a, b) => byStartAsc(b, a));
  const unpaidRecords = pendingRecords.filter(needsPayment);
  const awaitingDoctorCount = pendingRecords.length - unpaidRecords.length;
  const completedAppointmentCount = appointmentRecords.filter((item) => item.status === "completed").length;
  const nextAppointment = scheduledRecords.find((item) => item.status === "in_progress" || isUpcoming(item))
    ?? pendingRecords.find(isUpcoming) ?? null;
  const nextAppointmentParts = appointmentDateParts(nextAppointment?.starts_at);
  const nextAppointmentStatus = nextAppointment ? patientStatus(nextAppointment, now) : null;
  const nextAppointmentJoinState = nextAppointment ? sessionJoinState(nextAppointment, now) : "unavailable";

  const tabRecords = appointmentTab === "scheduled" ? scheduledRecords : appointmentTab === "pending" ? pendingRecords : historyRecords;
  const visibleAppointmentRecords = showAllAppointments ? tabRecords : tabRecords.slice(0, 5);

  const profileChecks = [
    { label: "Full name", done: Boolean(user.full_name) },
    { label: "Email", done: Boolean(user.email) },
    { label: "Phone number", done: Boolean(user.phone_number) },
    { label: "Date of birth", done: Boolean(user.date_of_birth) },
    { label: "Location", done: Boolean(user.client_profile?.location) },
    { label: "Emergency contact name", done: Boolean(user.client_profile?.emergency_contact_name) },
    { label: "Emergency contact phone", done: Boolean(user.client_profile?.emergency_contact_phone) },
  ];
  const missingProfileItems = profileChecks.filter((item) => !item.done);
  const profileCompletion = Math.round(((profileChecks.length - missingProfileItems.length) / profileChecks.length) * 100);
  const unreadCareUpdates = (dashboardSummary?.unread_notifications ?? 0) + (dashboardSummary?.unread_messages ?? 0);
  const filteredDoctors = selectedSpecialty === "All specialties"
    ? availableDoctors
    : availableDoctors.filter((doctor) => doctor.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase()));
  const visibleDoctors = showAllDoctors ? filteredDoctors : filteredDoctors.slice(0, 3);
  const todayLabel = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openAppointmentTab = (tab: PatientAppointmentTab) => {
    setAppointmentTab(tab);
    setShowAllAppointments(false);
    scrollToSection("appointments");
  };
  const openPayment = (appointment: BackendAppointment) => {
    setPaymentError(null);
    setPaymentAppointment(appointment);
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3, xl: 4 } }}>
      <Stack spacing={{ xs: 3, md: 3.5 }}>
        {/* Welcome */}
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "flex-end" } }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ color: "secondary.dark", fontWeight: 700 }}>{todayLabel}</Typography>
            <Typography
              component="h1"
              sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: { xs: "1.7rem", md: "2.1rem" }, letterSpacing: "-0.02em", lineHeight: 1.2, mt: 0.25, overflowWrap: "anywhere" }}
            >
              {getTimeBasedGreetingText(user)},{" "}
              <Box component="span" sx={{ color: "primary.main" }}>{user.first_name || user.full_name}</Box>
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {unreadCareUpdates > 0
                ? `You have ${unreadCareUpdates} unread care update${unreadCareUpdates === 1 ? "" : "s"}.`
                : "Here is an overview of your care."}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.25} sx={{ flexShrink: 0, "& .MuiButton-root": { flex: { xs: 1, md: "none" }, whiteSpace: "nowrap" } }}>
            <Button variant="outlined" startIcon={<AutoAwesome />} onClick={onOpenVirtualCare} sx={{ borderRadius: 999, px: 2.25, bgcolor: "white" }}>
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Wellness check-in</Box>
              <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>Check-in</Box>
            </Button>
            <Button variant="contained" startIcon={<CalendarMonth />} onClick={() => scrollToSection("care-professionals")} sx={{ borderRadius: 999, px: 2.5, boxShadow: "0 8px 20px rgba(17,94,89,0.22)" }}>
              Book a session
            </Button>
          </Stack>
        </Stack>

        {requestMessage ? (
          <Alert severity={requestMessage.startsWith("Request ") ? "success" : "error"} onClose={() => setRequestMessage(null)}>{requestMessage}</Alert>
        ) : null}

        {unpaidRecords.length > 0 ? (
          <Paper sx={{ ...patientCardSx, p: { xs: 2, sm: 2.25 }, bgcolor: "#FFF8EE", borderColor: "rgba(240,149,55,0.35)", boxShadow: "none" }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
                <Avatar sx={{ bgcolor: "rgba(240,149,55,0.18)", color: "secondary.dark" }}><Paid /></Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800 }}>
                    {unpaidRecords.length === 1 ? "1 session request is waiting for payment" : `${unpaidRecords.length} session requests are waiting for payment`}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">Doctors can accept your request once it is paid.</Typography>
                </Box>
              </Stack>
              <Stack direction="row" spacing={1}>
                {unpaidRecords.length > 1 ? (
                  <Button onClick={() => openAppointmentTab("pending")} sx={{ borderRadius: 999 }}>View all</Button>
                ) : null}
                <Button variant="contained" color="secondary" startIcon={<Paid />} onClick={() => openPayment(unpaidRecords[0])} sx={{ borderRadius: 999, color: "white", px: 2.25 }}>
                  Pay {formatFee(unpaidRecords[0].fee_cents, unpaidRecords[0].currency)}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        ) : null}

        {/* Stats */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, lg: 3 }}>
            <PatientStatTile tone="teal" icon={<CalendarMonth />} value={scheduledRecords.length.toString()} label="Scheduled" helper="Confirmed sessions" onClick={() => openAppointmentTab("scheduled")} />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <PatientStatTile tone="amber" icon={<Paid />} value={unpaidRecords.length.toString()} label="Payment due" helper="Requests to pay for" onClick={() => openAppointmentTab("pending")} />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <PatientStatTile tone="blue" icon={<Schedule />} value={awaitingDoctorCount.toString()} label="Awaiting doctor" helper="Paid, pending acceptance" onClick={() => openAppointmentTab("pending")} />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <PatientStatTile tone="violet" icon={<CheckCircle />} value={completedAppointmentCount.toString()} label="Completed" helper="Sessions attended" onClick={() => openAppointmentTab("history")} />
          </Grid>
        </Grid>

        {/* Next session + profile */}
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Paper
              sx={{
                ...patientCardSx,
                height: "100%",
                p: { xs: 2.5, md: 3.25 },
                color: "white",
                position: "relative",
                overflow: "hidden",
                border: 0,
                background: "radial-gradient(circle at 92% 0%, rgba(240,149,55,0.25), transparent 36%), linear-gradient(135deg, #0B4642 0%, #115E59 60%, #1B7D74 100%)",
                boxShadow: "0 18px 44px rgba(17,94,89,0.22)",
              }}
            >
              <Box aria-hidden sx={{ position: "absolute", width: 320, height: 320, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.08)", right: -110, bottom: -170 }} />
              <Stack spacing={2.5} sx={{ position: "relative", height: "100%" }}>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.6, textTransform: "uppercase", color: "#FFC27A" }}>
                    Next session
                  </Typography>
                  {nextAppointmentStatus ? (
                    <Box component="span" sx={{ px: 1.25, py: 0.4, borderRadius: 999, fontSize: 12.5, fontWeight: 750, bgcolor: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.2)" }}>
                      {nextAppointmentStatus.label}
                    </Box>
                  ) : null}
                </Stack>

                {appointmentLoadStatus === "loading" ? (
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 3 }}>
                    <CircularProgress size={22} sx={{ color: "white" }} />
                    <Typography sx={{ color: "rgba(255,255,255,0.8)" }}>Checking your care schedule...</Typography>
                  </Stack>
                ) : nextAppointment ? (
                  <>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 2, sm: 3 }} sx={{ alignItems: { sm: "center" } }}>
                      <Box sx={{ width: 92, flexShrink: 0, textAlign: "center", py: 1.25, borderRadius: 2.5, bgcolor: "white", color: "text.primary", boxShadow: "0 10px 24px rgba(0,0,0,0.15)" }}>
                        <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase", color: "secondary.dark" }}>
                          {nextAppointmentParts?.month ?? "TBA"}
                        </Typography>
                        <Typography sx={{ fontFamily: patientHeadingFont, fontSize: 36, fontWeight: 800, lineHeight: 1.05 }}>
                          {nextAppointmentParts?.day ?? "–"}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 650 }}>
                          {nextAppointmentParts?.weekday.slice(0, 3) ?? ""}
                        </Typography>
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: { xs: "1.45rem", md: "1.75rem" }, lineHeight: 1.2 }}>
                          {nextAppointment.professional.name}
                        </Typography>
                        <Typography sx={{ color: "rgba(255,255,255,0.75)", mt: 0.25 }}>{appointmentSpecialty(nextAppointment)}</Typography>
                        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap", mt: 1.5, color: "rgba(255,255,255,0.88)" }}>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                            <Schedule sx={{ fontSize: 18, color: "#FFC27A" }} />
                            <Typography variant="body2" sx={{ fontWeight: 650 }}>
                              {nextAppointmentParts ? `${nextAppointmentParts.full} · ${nextAppointmentParts.time}` : "Time to be agreed"}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                            {nextAppointment.session_mode === "physical" ? <LocationOn sx={{ fontSize: 18, color: "#FFC27A" }} /> : <Videocam sx={{ fontSize: 18, color: "#FFC27A" }} />}
                            <Typography variant="body2" sx={{ fontWeight: 650 }}>
                              {nextAppointment.session_mode === "physical" ? nextAppointment.location || "In-person session" : "Virtual session"}
                            </Typography>
                          </Stack>
                        </Stack>
                      </Box>
                    </Stack>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: "auto !important", pt: 1 }}>
                      {needsPayment(nextAppointment) ? (
                        <Button variant="contained" color="secondary" startIcon={<Paid />} onClick={() => openPayment(nextAppointment)} sx={{ borderRadius: 999, px: 2.5, color: "white" }}>
                          Pay to confirm
                        </Button>
                      ) : nextAppointmentJoinState === "open" ? (
                        <Button variant="contained" startIcon={<Videocam />} component={NextLink} href={sessionRoomHref(nextAppointment.id)} sx={{ borderRadius: 999, px: 2.5, bgcolor: "white", color: "primary.main", "&:hover": { bgcolor: "#F1F5F4" } }}>
                          Join session
                        </Button>
                      ) : (
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "rgba(255,255,255,0.75)" }}>
                          <Shield sx={{ fontSize: 18 }} />
                          <Typography variant="body2">
                            {nextAppointment.status === "pending_payment"
                              ? "Waiting for the doctor to accept."
                              : nextAppointment.session_mode === "physical"
                                ? "Please arrive a few minutes early."
                                : "You can join here 10 minutes before the session starts."}
                          </Typography>
                        </Stack>
                      )}
                      <Button endIcon={<ArrowForward />} onClick={() => openAppointmentTab(nextAppointment.status === "pending_payment" ? "pending" : "scheduled")} sx={{ borderRadius: 999, color: "white", "&:hover": { bgcolor: "rgba(255,255,255,0.1)" } }}>
                        All appointments
                      </Button>
                    </Stack>
                  </>
                ) : (
                  <Stack spacing={1.5} sx={{ alignItems: "flex-start", py: 1 }}>
                    <Typography sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: "1.5rem" }}>No upcoming sessions</Typography>
                    <Typography sx={{ color: "rgba(255,255,255,0.75)", maxWidth: 460 }}>
                      When you are ready, choose a verified professional and request a session that suits you.
                    </Typography>
                    <Button variant="contained" startIcon={<PersonSearch />} onClick={() => scrollToSection("care-professionals")} sx={{ borderRadius: 999, px: 2.5, mt: 1, bgcolor: "white", color: "primary.main", "&:hover": { bgcolor: "#F1F5F4" } }}>
                      Find a professional
                    </Button>
                  </Stack>
                )}
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Paper sx={{ ...patientCardSx, p: { xs: 2.5, md: 3 }, height: "100%" }}>
              <Stack spacing={2.25} sx={{ height: "100%" }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                  <Box sx={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
                    <CircularProgress variant="determinate" value={100} size={68} thickness={4.5} sx={{ color: "rgba(17,94,89,0.1)" }} />
                    <CircularProgress variant="determinate" value={profileCompletion} size={68} thickness={4.5} sx={{ position: "absolute", left: 0, color: profileCompletion === 100 ? "primary.main" : "secondary.main", "& circle": { strokeLinecap: "round" } }} />
                    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
                      <Typography sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: 16 }}>{profileCompletion}%</Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography sx={{ fontFamily: patientHeadingFont, fontWeight: 800, fontSize: "1.15rem" }}>
                      {profileCompletion === 100 ? "Profile complete" : "Complete your profile"}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {profileCompletion === 100 ? "Your providers have what they need." : "Helps your provider prepare for care."}
                    </Typography>
                  </Box>
                </Stack>

                {missingProfileItems.length > 0 ? (
                  <Stack spacing={1}>
                    {missingProfileItems.slice(0, 3).map((item) => (
                      <Stack key={item.label} direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                        <Box sx={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid rgba(240,149,55,0.6)", flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>Add {item.label.toLowerCase()}</Typography>
                      </Stack>
                    ))}
                    {missingProfileItems.length > 3 ? (
                      <Typography variant="caption" color="text.secondary" sx={{ pl: 3.75 }}>
                        +{missingProfileItems.length - 3} more
                      </Typography>
                    ) : null}
                  </Stack>
                ) : (
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                    <CheckCircle sx={{ color: "primary.main", fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>All details added</Typography>
                  </Stack>
                )}

                <Box sx={{ mt: "auto !important", pt: 1 }}>
                  <Button
                    fullWidth
                    variant={profileCompletion === 100 ? "outlined" : "contained"}
                    startIcon={<AccountCircle />}
                    onClick={onOpenProfile}
                    sx={{ borderRadius: 999 }}
                  >
                    {profileCompletion === 100 ? "View profile" : "Update profile"}
                  </Button>
                </Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                  <Shield sx={{ color: "primary.main", fontSize: 17, mt: 0.2 }} />
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                    Clinical notes stay private. Only summaries your provider shares appear here.
                  </Typography>
                </Stack>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        {/* Appointments */}
        <Paper id="appointments" sx={{ ...patientCardSx, p: { xs: 2, md: 3 }, scrollMarginTop: 92 }}>
          <Stack spacing={2}>
            <PatientSectionHeader title="My appointments" helper="Track, pay for, and join your care sessions." />
            {appointmentLoadStatus === "error" ? <Alert severity="error">{appointmentLoadError}</Alert> : null}
            <Tabs
              value={appointmentTab}
              onChange={(_, value: PatientAppointmentTab) => {
                setAppointmentTab(value);
                setShowAllAppointments(false);
              }}
              variant="scrollable"
              allowScrollButtonsMobile
              sx={{
                minHeight: 42,
                borderBottom: "1px solid rgba(20,33,61,0.08)",
                "& .MuiTab-root": { minHeight: 42, textTransform: "none", fontWeight: 700, fontSize: 14.5, px: 1.5, mr: 1 },
                "& .MuiTabs-indicator": { height: 3, borderRadius: "3px 3px 0 0" },
              }}
            >
              {([
                { value: "scheduled", label: "Scheduled", count: scheduledRecords.length },
                { value: "pending", label: "Pending", count: pendingRecords.length },
                { value: "history", label: "History", count: historyRecords.length },
              ] as const).map((tab) => (
                <Tab
                  key={tab.value}
                  value={tab.value}
                  label={
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <span>{tab.label}</span>
                      <Box component="span" sx={{ minWidth: 22, px: 0.75, py: 0.1, borderRadius: 999, fontSize: 12, fontWeight: 800, bgcolor: appointmentTab === tab.value ? "primary.main" : "rgba(20,33,61,0.07)", color: appointmentTab === tab.value ? "white" : "text.secondary" }}>
                        {tab.count}
                      </Box>
                    </Stack>
                  }
                />
              ))}
            </Tabs>

            {appointmentLoadStatus === "loading" ? (
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 3, px: 1 }}>
                <CircularProgress size={22} />
                <Typography color="text.secondary">Loading your appointments...</Typography>
              </Stack>
            ) : tabRecords.length === 0 ? (
              <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", py: 4 }}>
                <Avatar sx={{ bgcolor: "rgba(17,94,89,0.08)", color: "primary.main" }}><CalendarMonth /></Avatar>
                <Typography sx={{ fontWeight: 750 }}>
                  {appointmentTab === "scheduled" ? "No scheduled sessions" : appointmentTab === "pending" ? "No pending requests" : "No past sessions yet"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {appointmentTab === "history" ? "Completed and cancelled sessions will appear here." : "Book a session with a verified professional to get started."}
                </Typography>
              </Stack>
            ) : (
              <Stack divider={<Divider flexItem sx={{ borderColor: "rgba(20,33,61,0.06)" }} />} sx={{ mx: { xs: -1, sm: -1 } }}>
                {visibleAppointmentRecords.map((appointment) => (
                  <PatientAppointmentRow key={appointment.id} appointment={appointment} now={now} onPay={openPayment} />
                ))}
              </Stack>
            )}

            {tabRecords.length > 5 ? (
              <Button onClick={() => setShowAllAppointments((current) => !current)} endIcon={<ArrowForward sx={{ transform: showAllAppointments ? "rotate(-90deg)" : "rotate(90deg)" }} />} sx={{ alignSelf: "center", borderRadius: 999 }}>
                {showAllAppointments ? "Show fewer" : `Show all ${tabRecords.length}`}
              </Button>
            ) : null}
          </Stack>
        </Paper>

        {/* Find professionals */}
        <Box id="care-professionals" sx={{ scrollMarginTop: 92 }}>
          <Stack spacing={2}>
            <PatientSectionHeader
              title="Find a professional"
              helper={`${availableDoctors.length} verified provider${availableDoctors.length === 1 ? "" : "s"} accepting new clients.`}
              action={filteredDoctors.length > 3 ? (
                <Button variant="outlined" endIcon={<ArrowForward />} onClick={() => setShowAllDoctors((current) => !current)} sx={{ borderRadius: 999, bgcolor: "white" }}>
                  {showAllDoctors ? "Show fewer" : `View all ${filteredDoctors.length}`}
                </Button>
              ) : undefined}
            />

            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              {["All specialties", ...specialties].map((specialty) => {
                const selected = selectedSpecialty === specialty;
                return (
                  <Chip
                    key={specialty}
                    icon={specialty === "All specialties" ? <Search /> : undefined}
                    label={specialty}
                    color={selected ? "primary" : "default"}
                    variant={selected ? "filled" : "outlined"}
                    onClick={() => {
                      setSelectedSpecialty(specialty);
                      setShowAllDoctors(false);
                    }}
                    sx={{ fontWeight: 650, bgcolor: selected ? undefined : "white" }}
                  />
                );
              })}
            </Stack>

            <Grid container spacing={2.5}>
              {doctorLoadStatus === "loading" ? (
                <Grid size={{ xs: 12 }}>
                  <Paper sx={{ ...patientCardSx, p: 3 }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                      <CircularProgress size={24} />
                      <Typography color="text.secondary">Loading available professionals...</Typography>
                    </Stack>
                  </Paper>
                </Grid>
              ) : null}

              {doctorLoadStatus === "error" ? (
                <Grid size={{ xs: 12 }}>
                  <Alert severity="error">{doctorLoadError}</Alert>
                </Grid>
              ) : null}

              {doctorLoadStatus === "ready" && filteredDoctors.length === 0 ? (
                <Grid size={{ xs: 12 }}>
                  <Paper sx={{ ...patientCardSx, p: 3, textAlign: "center", boxShadow: "none" }}>
                    <Typography sx={{ fontWeight: 750 }}>
                      {availableDoctors.length === 0 ? "No professionals are available right now." : `No available professionals match ${selectedSpecialty}.`}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {availableDoctors.length === 0 ? "Please check back soon." : "Try another specialty or view all professionals."}
                    </Typography>
                  </Paper>
                </Grid>
              ) : null}

              {visibleDoctors.map((professional) => (
                <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={professional.id}>
                  <ProfessionalCard
                    professional={professional}
                    onRequest={openRequestDialog}
                    requesting={requestingDoctorId === professional.id}
                  />
                </Grid>
              ))}
            </Grid>
          </Stack>
        </Box>

        <Dialog
          open={Boolean(requestConfirmationDoctor)}
          onClose={() => {
            if (!requestingDoctorId) setRequestConfirmationDoctor(null);
          }}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
        >
          <Box sx={{ height: 6, background: "linear-gradient(90deg, #115E59 0%, #1A8D85 66%, #F09537 100%)" }} />
          <DialogContent sx={{ p: { xs: 2.5, sm: 3.25 } }}>
            <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
              <Avatar sx={{ width: 62, height: 62, bgcolor: "rgba(17,94,89,0.11)", color: "primary.main" }}>
                <PersonSearch sx={{ fontSize: 32 }} />
              </Avatar>
              <Box>
                <Typography variant="h5">Book your session</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.65 }}>
                  Choose when you would like to meet{" "}
                  <Box component="span" sx={{ color: "text.primary", fontWeight: 850 }}>
                    {requestConfirmationDoctor?.name}
                  </Box>
                  .
                </Typography>
              </Box>

              {requestConfirmationDoctor ? (
                <Paper variant="outlined" sx={{ width: "100%", p: 1.75, borderRadius: 2, bgcolor: "rgba(17,94,89,0.025)", boxShadow: "none" }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", textAlign: "left" }}>
                    <Avatar sx={{ bgcolor: "primary.main" }}>{requestConfirmationDoctor.initials}</Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 800 }} noWrap>{requestConfirmationDoctor.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {requestConfirmationDoctor.specialty} · {requestConfirmationDoctor.sessionMode}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              ) : null}

              <Box sx={{ width: "100%", textAlign: "left" }}>
                <TextField
                  fullWidth
                  label="Session date and time"
                  type="datetime-local"
                  value={requestedStartsAt}
                  onChange={(event) => {
                    setRequestDialogError(null);
                    setRequestedStartsAt(event.target.value);
                  }}
                  slotProps={{
                    inputLabel: { shrink: true },
                    htmlInput: { min: toLocalInputValue(new Date(now + MIN_BOOKING_NOTICE_MS)), step: 900 },
                  }}
                  helperText="Book at least 12 hours ahead. The session room opens 10 minutes before the start time."
                />
              </Box>

              {requestDialogError ? <Alert severity="error" sx={{ width: "100%", textAlign: "left" }}>{requestDialogError}</Alert> : null}

              <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ width: "100%", justifyContent: "flex-end" }}>
                <Button
                  variant="outlined"
                  color="inherit"
                  disabled={Boolean(requestingDoctorId)}
                  onClick={() => setRequestConfirmationDoctor(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckCircle />}
                  disabled={Boolean(requestingDoctorId) || !requestConfirmationDoctor}
                  onClick={async () => {
                    if (!requestConfirmationDoctor) return;
                    const appointment = await handleRequestDoctor(requestConfirmationDoctor);
                    if (appointment) {
                      setRequestConfirmationDoctor(null);
                      setPaymentError(null);
                      if (appointment.fee_cents > 0) {
                        setPaymentAppointment(appointment);
                      } else {
                        setRequestMessage(`Request sent to ${appointment.professional.name}. No payment is required for this session.`);
                      }
                    }
                  }}
                >
                  {requestingDoctorId ? "Creating request..." : "Continue to payment"}
                </Button>
              </Stack>
            </Stack>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(paymentAppointment)}
          onClose={() => {
            if (!paymentInitializing) setPaymentAppointment(null);
          }}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
        >
          <Box sx={{ height: 7, background: "linear-gradient(90deg, #0BA4DB 0%, #08A88A 100%)" }} />
          <DialogContent sx={{ p: { xs: 2.5, sm: 3.25 } }}>
            <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
              <Avatar sx={{ width: 66, height: 66, bgcolor: "rgba(11,164,219,0.11)", color: "#087FA8" }}>
                <Paid sx={{ fontSize: 34 }} />
              </Avatar>
              <Box>
                <Typography variant="overline" sx={{ color: "#087FA8", fontWeight: 900, letterSpacing: 1.4 }}>SECURE CHECKOUT</Typography>
                <Typography variant="h5">Complete your service request</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.65 }}>
                  Pay securely with Paystack so {paymentAppointment?.professional.name} can accept and schedule your session.
                </Typography>
              </Box>

              <Paper variant="outlined" sx={{ width: "100%", p: 2, bgcolor: "#F8FBFC", boxShadow: "none" }}>
                <Stack spacing={1.25}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">Professional</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, textAlign: "right" }}>{paymentAppointment?.professional.name}</Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, alignItems: "baseline" }}>
                    <Typography variant="body2" color="text.secondary">Amount due</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: "primary.main" }}>
                      {formatFee(paymentAppointment?.fee_cents, paymentAppointment?.currency)}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>

              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", textAlign: "left" }}>
                <Shield sx={{ color: "primary.main", fontSize: 19, mt: 0.15 }} />
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                  Card and mobile-money details are entered on Paystack&apos;s secure checkout. Teladoc never stores them.
                </Typography>
              </Stack>

              {paymentError ? <Alert severity="error" sx={{ width: "100%", textAlign: "left" }}>{paymentError}</Alert> : null}

              <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ width: "100%" }}>
                <Button fullWidth variant="outlined" color="inherit" disabled={paymentInitializing} onClick={() => setPaymentAppointment(null)}>
                  Pay later
                </Button>
                <Button
                  fullWidth
                  variant="contained"
                  disabled={paymentInitializing || !paymentAppointment}
                  onClick={() => paymentAppointment && void handlePaystackPayment(paymentAppointment)}
                  startIcon={paymentInitializing ? <CircularProgress size={17} color="inherit" /> : <Paid />}
                >
                  {paymentInitializing ? "Opening Paystack..." : "Pay securely"}
                </Button>
              </Stack>
            </Stack>
          </DialogContent>
        </Dialog>

        <SessionRatingDialog
          key={ratingAppointment?.id ?? "dashboard-rating-dialog"}
          open={Boolean(ratingAppointment)}
          appointment={ratingAppointment ? {
            id: ratingAppointment.id,
            professionalName: ratingAppointment.professional.name,
            completedAt: ratingAppointment.completed_at,
          } : null}
          submitting={submittingRating}
          error={ratingError}
          onClose={() => {
            setRatingError(null);
            setRatingAppointment(null);
          }}
          onSubmit={handleSubmitRating}
        />
      </Stack>
    </Container>
  );
}

function AppointmentList({
  title,
  helper,
  items = appointments,
  emptyText = "No appointments to show.",
  onPay,
}: {
  title: string;
  helper: string;
  items?: Appointment[];
  emptyText?: string;
  onPay?: (appointment: Appointment) => void;
}) {
  return (
    <Paper sx={{ p: 3, height: "100%" }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h5">{title}</Typography>
          <Typography color="text.secondary">{helper}</Typography>
        </Box>
        <Stack spacing={1.5}>
          {items.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography color="text.secondary">{emptyText}</Typography>
            </Paper>
          ) : null}

          {items.map((appointment) => (
            <Paper key={appointment.id} variant="outlined" sx={{ p: 2 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between" }}>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontWeight: 750 }}>{appointment.patient}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {appointment.professional} · {appointment.mode} · {appointment.time}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {appointment.reason}
                  </Typography>
                  {appointment.status === "Declined" && appointment.declineReason ? (
                    <Typography variant="body2" color="text.secondary">
                      Decline reason: {appointment.declineReason}
                    </Typography>
                  ) : null}
                  {appointment.meetingUrl ? (
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Videocam />}
                      href={appointment.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      sx={{ alignSelf: "flex-start", mt: 0.5 }}
                    >
                      Join live session
                    </Button>
                  ) : null}
                  {onPay && appointment.status === "Requested" && appointment.paymentStatus !== "paid" ? (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<Paid />}
                      onClick={() => onPay(appointment)}
                      sx={{ alignSelf: "flex-start", mt: 0.5 }}
                    >
                      Pay securely
                    </Button>
                  ) : null}
                </Stack>
                <Stack spacing={0.75} sx={{ alignItems: { xs: "flex-start", sm: "flex-end" } }}>
                  <Chip label={appointment.status} color={statusColor(appointment.status)} />
                  {appointment.paymentStatus === "paid" ? <Chip label="Payment received" color="success" size="small" variant="outlined" /> : null}
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

function WorkspacePanel({
  title,
  helper,
  icon,
  items,
}: {
  title: string;
  helper: string;
  icon: ReactNode;
  items: WorkspaceItem[];
}) {
  return (
    <Paper sx={{ p: 3, height: "100%", borderRadius: 3, border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 14px 36px rgba(20,33,61,0.07)" }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box>
            <Typography variant="h5">{title}</Typography>
            <Typography color="text.secondary">{helper}</Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(240,149,55,0.16)", color: "secondary.dark" }}>{icon}</Avatar>
        </Stack>
        <Stack spacing={1.5}>
          {items.map((item) => (
            <Paper key={item.title} variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: "rgba(20,33,61,0.08)", bgcolor: "rgba(246,248,250,0.72)", boxShadow: "none", transition: "border-color 160ms ease, transform 160ms ease", "&:hover": { borderColor: "rgba(17,94,89,0.3)", transform: "translateX(3px)" } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Avatar sx={{ bgcolor: "rgba(17, 94, 89, 0.1)", color: "primary.main" }}>
                  <AssignmentTurnedIn />
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography sx={{ fontWeight: 750 }}>{item.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.description}
                  </Typography>
                </Box>
                <Chip label={item.meta} size="small" />
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

function DoctorDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const [requestedAppointments, setRequestedAppointments] = useState<BackendAppointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [actingAppointmentId, setActingAppointmentId] = useState<string | null>(null);
  const [schedulingAppointmentId, setSchedulingAppointmentId] = useState<string | null>(null);
  const [scheduleFormError, setScheduleFormError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Re-evaluate join buttons as session rooms open and close.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const [decliningAppointmentId, setDecliningAppointmentId] = useState<string | null>(null);
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>({});
  const [declineFormError, setDeclineFormError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setAppointmentLoadStatus("loading");
      setAppointmentLoadError(null);

      try {
        const records = await appointmentApi.list(accessToken);
        if (!active) return;
        setRequestedAppointments(records);
        setAppointmentLoadStatus("ready");
      } catch (error) {
        if (!active) return;
        setAppointmentLoadError(formatApiError(error));
        setAppointmentLoadStatus("error");
      }
    }

    loadAppointments();

    return () => {
      active = false;
    };
  }, [accessToken]);

  async function refreshAppointments() {
    const records = await appointmentApi.list(accessToken);
    setRequestedAppointments(records);
    setAppointmentLoadStatus("ready");
  }

  function openScheduleDialog(appointment: BackendAppointment) {
    setSchedulingAppointmentId(appointment.id);
    setScheduleFormError(null);
  }

  async function handleAcceptRequest(appointment: BackendAppointment) {
    setActingAppointmentId(appointment.id);
    setActionMessage(null);
    setScheduleFormError(null);

    try {
      // The client chose the session time when booking.
      await appointmentApi.accept(accessToken, appointment.id);
      await refreshAppointments();
      setSchedulingAppointmentId(null);
      setActionMessage(`Request from ${appointment.client.name} accepted.`);
    } catch (error) {
      setScheduleFormError(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  async function handleDeclineRequest(appointment: BackendAppointment) {
    const reason = declineReasons[appointment.id]?.trim();

    if (!reason) {
      setDeclineFormError("Please enter a reason before declining the request.");
      return;
    }

    setActingAppointmentId(appointment.id);
    setActionMessage(null);
    setDeclineFormError(null);

    try {
      await appointmentApi.decline(accessToken, appointment.id, reason);
      await refreshAppointments();
      setDecliningAppointmentId(null);
      setDeclineReasons((current) => ({ ...current, [appointment.id]: "" }));
      setActionMessage(`Request from ${appointment.client.name} declined.`);
    } catch (error) {
      setDeclineFormError(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  async function handleClearSession(appointment: BackendAppointment) {
    setActingAppointmentId(appointment.id);
    setActionMessage(null);

    try {
      await appointmentApi.clear(accessToken, appointment.id);
      await refreshAppointments();
      setActionMessage(`Session for ${appointment.client.name} cleared.`);
    } catch (error) {
      setActionMessage(formatApiError(error));
    } finally {
      setActingAppointmentId(null);
    }
  }

  // Confirmed sessions whose room has closed are over and move to the cleared list.
  const isSessionOver = (appointment: BackendAppointment) =>
    appointment.status === "confirmed" && sessionJoinState(appointment, now) === "closed";
  const activeAppointments = requestedAppointments.filter((appointment) =>
    ["pending_payment", "confirmed", "in_progress"].includes(appointment.status) && !isSessionOver(appointment),
  );
  const clearedAppointments = requestedAppointments.filter((appointment) =>
    ["completed", "declined", "cancelled_by_client", "cancelled_by_professional", "no_show"].includes(appointment.status) || isSessionOver(appointment),
  );
  const activeRequestCount = activeAppointments.length;
  const pendingRequestCount = requestedAppointments.filter((appointment) => appointment.status === "pending_payment").length;
  const scheduledSessionCount = requestedAppointments.filter((appointment) => ["confirmed", "in_progress"].includes(appointment.status)).length;
  const completedSessionCount = requestedAppointments.filter((appointment) => appointment.status === "completed").length;
  const appointmentOutcomeCount = requestedAppointments.filter((appointment) =>
    ["completed", "declined", "cancelled_by_client", "cancelled_by_professional", "no_show"].includes(appointment.status),
  ).length;
  const practiceCompletionRate = dashboardSummary?.completion_rate
    ?? (appointmentOutcomeCount > 0 ? Math.round((completedSessionCount / appointmentOutcomeCount) * 100) : 0);
  const grossEarnings = dashboardSummary?.gross_earnings_cents ?? 0;
  const netEarnings = dashboardSummary?.net_earnings_cents ?? 0;
  const netEarningsRate = grossEarnings > 0 ? Math.round((netEarnings / grossEarnings) * 100) : 0;
  const professionalRating = dashboardSummary?.rating_average ?? user.professional_profile?.rating_average ?? 0;
  const schedulingAppointment = requestedAppointments.find((appointment) => appointment.id === schedulingAppointmentId) ?? null;
  const decliningAppointment = requestedAppointments.find((appointment) => appointment.id === decliningAppointmentId) ?? null;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3, xl: 4 } }}>
      <Stack spacing={3}>
        <DoctorGreetingCard user={user} requestedAppointmentCount={activeRequestCount} />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="amber" icon={<PersonSearch />} label="New requests" value={pendingRequestCount.toString()} helper="Waiting for your response" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="blue" icon={<CalendarMonth />} label="Scheduled sessions" value={scheduledSessionCount.toString()} helper="Confirmed and active care" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="teal" icon={<CheckCircle />} label="Completed sessions" value={completedSessionCount.toString()} helper="Sessions marked complete" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="violet" icon={<Schedule />} label="Booking availability" value={user.professional_profile?.accepting_clients ? "Open" : "Closed"} helper="Current client-facing status" />
          </Grid>
        </Grid>

        <DashboardInsightsCard
          title="Practice pulse"
          helper="Live signals for caseload, outcomes, reputation, and earnings."
          items={[
            { label: "Session completion", value: `${practiceCompletionRate}%`, helper: "Completed sessions across resolved appointments.", progress: practiceCompletionRate, tone: "teal" },
            { label: "Clients supported", value: (dashboardSummary?.total_clients ?? 0).toString(), helper: "Distinct clients with completed sessions.", progress: Math.min((dashboardSummary?.total_clients ?? 0) * 8, 100), tone: "blue" },
            { label: "Client rating", value: professionalRating > 0 ? `${professionalRating.toFixed(1)}/5` : "New", helper: `${dashboardSummary?.rating_count ?? user.professional_profile?.rating_count ?? 0} published reviews.`, progress: professionalRating > 0 ? professionalRating * 20 : 0, tone: "violet" },
            { label: "Net earnings", value: formatFee(netEarnings, dashboardSummary?.currency ?? user.professional_profile?.currency), helper: `${netEarningsRate}% of gross earnings after platform fees.`, progress: netEarningsRate, tone: "amber" },
          ]}
        />

        <Grid id="appointments" container spacing={2.5} sx={{ scrollMarginTop: 92 }}>
          <Grid size={{ xs: 12, lg: 7 }}>
            {appointmentLoadStatus === "error" ? <Alert severity="error" sx={{ mb: 2 }}>{appointmentLoadError}</Alert> : null}
            {actionMessage ? <Alert severity={actionMessage.includes("accepted") || actionMessage.includes("declined") || actionMessage.includes("cleared") ? "success" : "error"} sx={{ mb: 2 }}>{actionMessage}</Alert> : null}
            <Paper sx={{ p: 3, height: "100%" }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="h5">Client service requests</Typography>
                  <Typography color="text.secondary">
                    {appointmentLoadStatus === "loading" ? "Loading client requests..." : "Accept requests or decline them with a reason for the client."}
                  </Typography>
                </Box>

                <Stack spacing={1.5}>
                  {activeAppointments.length === 0 ? (
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography color="text.secondary">No client service requests yet.</Typography>
                    </Paper>
                  ) : null}

                  {activeAppointments.map((appointment) => {
                    const displayAppointment = backendAppointmentToAppointment(appointment);
                    const canRespond = appointment.status === "pending_payment";
                    const paymentReceived = appointment.fee_cents === 0 || appointment.payment_status === "paid";
                    const canClear = appointment.status === "confirmed" || appointment.status === "in_progress";
                    const isActing = actingAppointmentId === appointment.id;
                    const joinState = sessionJoinState(appointment, now);

                    return (
                      <Paper key={appointment.id} variant="outlined" sx={{ p: 2 }}>
                        <Stack spacing={1.5}>
                          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between" }}>
                            <Box>
                              <Typography sx={{ fontWeight: 750 }}>{appointment.client.name}</Typography>
                              <Typography variant="body2" color="text.secondary">
                                {displayAppointment.mode} session · {displayAppointment.time}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {displayAppointment.reason}
                              </Typography>
                              {displayAppointment.status === "Declined" && displayAppointment.declineReason ? (
                                <Typography variant="body2" color="text.secondary">
                                  Decline reason: {displayAppointment.declineReason}
                                </Typography>
                              ) : null}
                              {joinState === "open" ? (
                                <Button
                                  variant="contained"
                                  size="small"
                                  startIcon={<Videocam />}
                                  component={NextLink}
                                  href={sessionRoomHref(appointment.id)}
                                  sx={{ alignSelf: "flex-start", mt: 0.75 }}
                                >
                                  Join session
                                </Button>
                              ) : joinState === "early" ? (
                                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                                  The session room opens 10 minutes before the start time.
                                </Typography>
                              ) : null}
                            </Box>
                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", justifyContent: { sm: "flex-end" } }}>
                              {canRespond ? (
                                <Chip
                                  label={paymentReceived ? "Payment received" : "Awaiting payment"}
                                  color={paymentReceived ? "success" : "warning"}
                                  variant={paymentReceived ? "filled" : "outlined"}
                                />
                              ) : null}
                              <Chip label={displayAppointment.status} color={statusColor(displayAppointment.status)} />
                            </Stack>
                          </Stack>

                          {canRespond ? (
                            <Stack spacing={1.5}>
                              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                                <Button
                                  size="small"
                                  variant="contained"
                                  startIcon={<CheckCircle />}
                                  disabled={isActing || !paymentReceived}
                                  onClick={() => openScheduleDialog(appointment)}
                                >
                                  {paymentReceived ? "Accept" : "Awaiting payment"}
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  disabled={isActing}
                                  onClick={() => {
                                    setDecliningAppointmentId(appointment.id);
                                    setDeclineFormError(null);
                                  }}
                                >
                                  Decline with reason
                                </Button>
                              </Stack>
                            </Stack>
                          ) : null}

                          {canClear ? (
                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<CheckCircle />}
                                disabled={isActing}
                                onClick={() => handleClearSession(appointment)}
                              >
                                {isActing ? "Clearing..." : "Clear session"}
                              </Button>
                            </Stack>
                          ) : null}
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </Stack>
            </Paper>
            <Paper sx={{ p: 3, mt: 3 }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="h5">Your cleared sessions</Typography>
                  <Typography color="text.secondary">Sessions you have completed, declined, cancelled, or marked as done.</Typography>
                </Box>

                <Stack spacing={1.5}>
                  {clearedAppointments.length === 0 ? (
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography color="text.secondary">No cleared sessions yet.</Typography>
                    </Paper>
                  ) : null}

                  {clearedAppointments.map((appointment) => {
                    const displayAppointment = backendAppointmentToAppointment(appointment);
                    const duration = formatMeetingDuration(appointment.meeting?.duration_seconds);

                    return (
                      <Paper key={appointment.id} variant="outlined" sx={{ p: 2 }}>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between" }}>
                          <Box>
                            <Typography sx={{ fontWeight: 750 }}>{appointment.client.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {displayAppointment.mode} session · {displayAppointment.time}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {displayAppointment.reason}
                            </Typography>
                            {displayAppointment.status === "Declined" && displayAppointment.declineReason ? (
                              <Typography variant="body2" color="text.secondary">
                                Decline reason: {displayAppointment.declineReason}
                              </Typography>
                            ) : null}
                            {duration ? (
                              <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 700, mt: 0.5 }}>
                                Session lasted {duration}
                              </Typography>
                            ) : null}
                          </Box>
                          <Chip
                            label={isSessionOver(appointment) ? "Not attended" : displayAppointment.status}
                            color={isSessionOver(appointment) ? "error" : statusColor(displayAppointment.status)}
                            variant={isSessionOver(appointment) ? "outlined" : "filled"}
                            sx={{ alignSelf: "flex-start" }}
                          />
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </Stack>
            </Paper>
            <Dialog
              open={Boolean(schedulingAppointment)}
              onClose={() => {
                if (actingAppointmentId) return;
                setSchedulingAppointmentId(null);
                setScheduleFormError(null);
              }}
              fullWidth
              maxWidth="sm"
            >
              <DialogContent sx={{ p: { xs: 2.5, md: 3 } }}>
                {schedulingAppointment ? (
                  <Stack spacing={2.5}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                      <Box>
                        <Typography variant="h5">Accept session request</Typography>
                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          {schedulingAppointment.client.name} chose the time below. Accepting confirms it and opens a session room in the app.
                        </Typography>
                      </Box>
                      <IconButton
                        aria-label="Close schedule session"
                        disabled={actingAppointmentId === schedulingAppointment.id}
                        onClick={() => {
                          setSchedulingAppointmentId(null);
                          setScheduleFormError(null);
                        }}
                      >
                        <Close />
                      </IconButton>
                    </Stack>

                    {scheduleFormError ? <Alert severity="error">{scheduleFormError}</Alert> : null}

                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography sx={{ fontWeight: 750 }}>{schedulingAppointment.client.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {backendAppointmentToAppointment(schedulingAppointment).mode} session · {backendAppointmentToAppointment(schedulingAppointment).reason}
                      </Typography>
                    </Paper>

                    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", p: 2, borderRadius: 2, bgcolor: "rgba(17,94,89,0.06)" }}>
                      <CalendarMonth sx={{ color: "primary.main" }} />
                      <Box>
                        <Typography variant="body2" color="text.secondary">Requested time</Typography>
                        <Typography sx={{ fontWeight: 800 }}>{formatDisplayDateTime(schedulingAppointment.starts_at)}</Typography>
                      </Box>
                    </Stack>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
                      <Button
                        variant="outlined"
                        disabled={actingAppointmentId === schedulingAppointment.id}
                        onClick={() => {
                          setSchedulingAppointmentId(null);
                          setScheduleFormError(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="contained"
                        startIcon={<Videocam />}
                        disabled={actingAppointmentId === schedulingAppointment.id}
                        onClick={() => handleAcceptRequest(schedulingAppointment)}
                      >
                        {actingAppointmentId === schedulingAppointment.id ? "Accepting..." : "Accept request"}
                      </Button>
                    </Stack>
                  </Stack>
                ) : null}
              </DialogContent>
            </Dialog>
            <Dialog
              open={Boolean(decliningAppointment)}
              onClose={() => {
                if (actingAppointmentId) return;
                setDecliningAppointmentId(null);
                setDeclineFormError(null);
              }}
              fullWidth
              maxWidth="sm"
            >
              <DialogContent sx={{ p: { xs: 2.5, md: 3 } }}>
                {decliningAppointment ? (
                  <Stack spacing={2.5}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                      <Box>
                        <Typography variant="h5">Decline request</Typography>
                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          Tell {decliningAppointment.client.name} why you cannot accept this request.
                        </Typography>
                      </Box>
                      <IconButton
                        aria-label="Close decline reason"
                        disabled={actingAppointmentId === decliningAppointment.id}
                        onClick={() => {
                          setDecliningAppointmentId(null);
                          setDeclineFormError(null);
                        }}
                      >
                        <Close />
                      </IconButton>
                    </Stack>

                    {declineFormError ? <Alert severity="error">{declineFormError}</Alert> : null}

                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography sx={{ fontWeight: 750 }}>{decliningAppointment.client.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {backendAppointmentToAppointment(decliningAppointment).mode} session · {backendAppointmentToAppointment(decliningAppointment).time}
                      </Typography>
                    </Paper>

                    <TextField
                      label="Reason for decline"
                      multiline
                      minRows={4}
                      value={declineReasons[decliningAppointment.id] ?? ""}
                      onChange={(event) => {
                        setDeclineFormError(null);
                        setDeclineReasons((current) => ({
                          ...current,
                          [decliningAppointment.id]: event.target.value,
                        }));
                      }}
                      autoFocus
                    />

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
                      <Button
                        variant="outlined"
                        disabled={actingAppointmentId === decliningAppointment.id}
                        onClick={() => {
                          setDecliningAppointmentId(null);
                          setDeclineFormError(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="contained"
                        color="error"
                        disabled={actingAppointmentId === decliningAppointment.id}
                        onClick={() => handleDeclineRequest(decliningAppointment)}
                      >
                        {actingAppointmentId === decliningAppointment.id ? "Declining..." : "Send decline"}
                      </Button>
                    </Stack>
                  </Stack>
                ) : null}
              </DialogContent>
            </Dialog>
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <WorkspacePanel title="Doctor notifications" helper="Unread messages, session reminders, and record updates." icon={<Notifications />} items={notifications} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <WorkspacePanel title="My schedule" helper="Availability windows, time off, and appointment preparation." icon={<Schedule />} items={professionalWorkspace} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Paper sx={{ p: 3, height: "100%" }}>
              <Stack spacing={2}>
                <Typography variant="h5">Clinical actions</Typography>
                <Typography color="text.secondary">Private notes and diagnosis stay hidden from clients until a summary is shared.</Typography>
                <Divider />
                <Button variant="contained" startIcon={<Shield />}>
                  Update session record
                </Button>
                <Button variant="outlined" startIcon={<Forum />}>
                  Reply to client message
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}

function DoctorApprovalPending({
  user,
  accessToken,
  onUpdateProfile,
}: {
  user: AuthUser;
  accessToken: string;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>;
}) {
  const profile = user.professional_profile;
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitMessage, setResubmitMessage] = useState<string | null>(null);
  const [resubmitted, setResubmitted] = useState(false);
  const verificationStatus = resubmitted ? "pending" : profile?.verification_status ?? user.status;
  const isRejected = verificationStatus === "rejected";

  async function handleResubmit(formData: FormData) {
    const reviewNote = String(formData.get("review_note") ?? "").trim();

    setResubmitting(true);
    setResubmitMessage(null);

    try {
      await onUpdateProfile({
        profile: {
          license_number: String(formData.get("license_number") ?? ""),
          headline: String(formData.get("headline") ?? ""),
          location: String(formData.get("location") ?? ""),
          years_experience: Number(formData.get("years_experience") ?? 0),
          virtual_fee_cents: Number(formData.get("virtual_fee_cents") ?? 0),
          physical_fee_cents: Number(formData.get("physical_fee_cents") ?? 0),
          session_duration_minutes: Number(formData.get("session_duration_minutes") ?? 50),
          accepting_clients: false,
        },
      });

      await verificationApi.submit(accessToken, [
        {
          type: "doctor_resubmission",
          note: reviewNote || "Updated doctor details submitted for review.",
          license_number: String(formData.get("license_number") ?? ""),
          submitted_at: new Date().toISOString(),
        },
      ]);

      setResubmitted(true);
      setResubmitMessage("Your updated doctor application has been sent back to the super admin for review.");
    } catch (error) {
      setResubmitMessage(formatApiError(error));
    } finally {
      setResubmitting(false);
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={3}>
        <Paper
          sx={{
            p: { xs: 2.5, md: 4 },
            color: "white",
            bgcolor: "#115E59",
            background: "linear-gradient(135deg, rgba(17,94,89,0.98), rgba(20,33,61,0.94))",
          }}
        >
          <Stack spacing={2}>
            <Avatar sx={{ width: 64, height: 64, bgcolor: "white", color: "primary.main" }}>
              <Shield fontSize="large" />
            </Avatar>
            <Box>
              <GreetingTypography user={user} />
              <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 0.75, maxWidth: 720 }}>
                {isRejected
                  ? "Your doctor application was not approved. Update your details and resubmit them for another super admin review."
                  : "Your doctor account was created successfully and is waiting for super admin approval before your workspace and client booking profile become available."}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip label={formatRole(verificationStatus)} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
              <Chip label={profile ? formatRole(profile.professional_type) : "Doctor"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
            </Stack>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          {isRejected ? (
            <Box component="form" action={handleResubmit}>
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="h5">Resubmit application</Typography>
                  <Typography color="text.secondary">
                    Correct your doctor details and add a short note for the super admin.
                  </Typography>
                </Box>
                {resubmitMessage ? <Alert severity={resubmitted ? "success" : "error"}>{resubmitMessage}</Alert> : null}
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth required name="license_number" label="License number" size="small" defaultValue={profile?.license_number ?? ""} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth name="location" label="Location" size="small" defaultValue={profile?.location ?? ""} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField fullWidth name="headline" label="Professional headline" size="small" defaultValue={profile?.headline ?? ""} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField fullWidth name="years_experience" label="Years experience" type="number" size="small" defaultValue={profile?.years_experience ?? 0} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField fullWidth name="virtual_fee_cents" label="Virtual fee cents" type="number" size="small" defaultValue={profile?.virtual_fee_cents ?? 0} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField fullWidth name="physical_fee_cents" label="Physical fee cents" type="number" size="small" defaultValue={profile?.physical_fee_cents ?? 0} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField fullWidth name="session_duration_minutes" label="Session minutes" type="number" size="small" defaultValue={profile?.session_duration_minutes ?? 50} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      multiline
                      minRows={3}
                      name="review_note"
                      label="Note for review"
                      size="small"
                      placeholder="Explain what you corrected or what the super admin should review."
                    />
                  </Grid>
                </Grid>
                <Button type="submit" variant="contained" startIcon={<Shield />} disabled={resubmitting || resubmitted} sx={{ alignSelf: "flex-start" }}>
                  {resubmitting ? "Resubmitting..." : resubmitted ? "Submitted for review" : "Resubmit for review"}
                </Button>
              </Stack>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              <Typography variant="h5">What happens next</Typography>
              <Typography color="text.secondary">
                A super admin will review your license details. Once approved, you can manage appointments, availability, clinical records, and client messages.
              </Typography>
              {resubmitMessage ? <Alert severity="success">{resubmitMessage}</Alert> : null}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}

function PendingProfessionalsPanel({ accessToken }: { accessToken: string }) {
  const [applications, setApplications] = useState<PendingProfessionalApplication[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [actingProfileId, setActingProfileId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const records = await adminApi.listPendingProfessionals(accessToken);
        if (!active) return;
        setApplications(records);
        setStatus("ready");
      } catch (loadError) {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      }
    }

    loadApplications();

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

  return (
    <Paper sx={{ p: 3, height: "100%" }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box>
            <Typography variant="h5">Doctor approval queue</Typography>
            <Typography color="text.secondary">Approve first-time doctor registrations before they can use the doctor workspace.</Typography>
          </Box>
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <Shield />
          </Avatar>
        </Stack>

        {error ? <Alert severity="error">{error}</Alert> : null}

        {status === "loading" ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <CircularProgress size={20} />
            <Typography color="text.secondary">Loading pending doctors...</Typography>
          </Stack>
        ) : null}

        {status === "ready" && applications.length === 0 ? (
          <Alert severity="success">No doctors are waiting for approval.</Alert>
        ) : null}

        <Stack spacing={1.5}>
          {applications.map((application) => {
            const profile = application.professional_profile;
            const applicant = application.user;
            const acting = actingProfileId === profile.id;

            return (
              <Paper key={profile.id} variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}>
                    <Box>
                      <Typography sx={{ fontWeight: 800 }}>{applicant.full_name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {applicant.email} · {formatRole(profile.professional_type)}
                      </Typography>
                    </Box>
                    <Chip label={formatRole(profile.verification_status)} color="warning" size="small" />
                  </Stack>

                  <Grid container spacing={1.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ProfileField icon={<Badge />} label="License number" value={profile.license_number} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ProfileField icon={<LocationOn />} label="Location" value={profile.location} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ProfileField icon={<Language />} label="Languages" value={profile.languages?.join(", ")} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ProfileField icon={<Schedule />} label="Experience" value={`${profile.years_experience} years`} />
                    </Grid>
                  </Grid>

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <Button variant="contained" startIcon={<CheckCircle />} disabled={acting} onClick={() => handleApplicationAction(application, "approve")}>
                      {acting ? "Saving..." : "Approve doctor"}
                    </Button>
                    <Button variant="outlined" color="error" startIcon={<DeleteOutline />} disabled={acting} onClick={() => handleApplicationAction(application, "reject")}>
                      Reject
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}

function AvailableDoctorsPanel({ accessToken }: { accessToken: string }) {
  const [doctors, setDoctors] = useState<AdminProfessionalInsight[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setStatus("loading");
      setError(null);

      try {
        const profiles = await adminApi.listProfessionalInsights(accessToken);
        if (!active) return;
        setDoctors(profiles);
        setStatus("ready");
      } catch (loadError) {
        if (!active) return;
        setError(formatApiError(loadError));
        setStatus("error");
      }
    }

    loadDoctors();

    return () => {
      active = false;
    };
  }, [accessToken]);

  return (
    <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid rgba(20,33,61,0.07)", boxShadow: "0 14px 36px rgba(20,33,61,0.07)" }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box>
            <Typography variant="h5">Doctor performance</Typography>
            <Typography color="text.secondary">Ratings, completed care, and unique clients supported by verified doctors.</Typography>
          </Box>
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <PersonSearch />
          </Avatar>
        </Stack>

        {status === "loading" ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <CircularProgress size={20} />
            <Typography color="text.secondary">Loading doctor performance...</Typography>
          </Stack>
        ) : null}

        {status === "error" ? <Alert severity="error">{error}</Alert> : null}

        {status === "ready" && doctors.length === 0 ? (
          <Alert severity="info">No verified doctors have performance data yet.</Alert>
        ) : null}

        {doctors.length > 0 ? (
          <Grid container spacing={1.75}>
            {doctors.map(({ professional_profile: doctor, clients_served_count: clientsServed, completed_sessions_count: completedSessions }, index) => (
              <Grid size={{ xs: 12, md: 6, xl: 4 }} key={doctor.id}>
                <Paper
                  variant="outlined"
                  sx={{
                    height: "100%",
                    p: 2.25,
                    borderRadius: 2.5,
                    borderColor: "rgba(20,33,61,0.08)",
                    background: index % 3 === 1 ? "linear-gradient(145deg, #FFFFFF 55%, #FFF4E6 145%)" : index % 3 === 2 ? "linear-gradient(145deg, #FFFFFF 55%, #EAF2FC 145%)" : "linear-gradient(145deg, #FFFFFF 55%, #E5F4F2 145%)",
                    boxShadow: "none",
                  }}
                >
                  <Stack spacing={2}>
                    <Stack direction="row" spacing={1.4} sx={{ alignItems: "center" }}>
                      <Avatar sx={{ bgcolor: "primary.main", fontWeight: 800 }}>{initialsForName(doctor.name)}</Avatar>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography sx={{ fontWeight: 850 }} noWrap>{doctor.name}</Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {doctor.headline || formatRole(doctor.professional_type)}
                        </Typography>
                      </Box>
                      <Chip label={doctor.accepting_clients ? "Available" : "Offline"} color={doctor.accepting_clients ? "success" : "default"} size="small" />
                    </Stack>

                    <Grid container spacing={1}>
                      <Grid size={{ xs: 4 }}>
                        <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: "rgba(17,94,89,0.075)", textAlign: "center" }}>
                          <Typography variant="h6">{clientsServed}</Typography>
                          <Typography variant="caption" color="text.secondary">Clients served</Typography>
                        </Box>
                      </Grid>
                      <Grid size={{ xs: 4 }}>
                        <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: "rgba(37,99,169,0.075)", textAlign: "center" }}>
                          <Typography variant="h6">{completedSessions}</Typography>
                          <Typography variant="caption" color="text.secondary">Sessions</Typography>
                        </Box>
                      </Grid>
                      <Grid size={{ xs: 4 }}>
                        <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: "rgba(240,149,55,0.1)", textAlign: "center" }}>
                          <Stack direction="row" spacing={0.35} sx={{ justifyContent: "center", alignItems: "center" }}>
                            <Star sx={{ color: "secondary.main", fontSize: 18 }} />
                            <Typography variant="h6">{doctor.rating_count > 0 ? doctor.rating_average.toFixed(1) : "—"}</Typography>
                          </Stack>
                          <Typography variant="caption" color="text.secondary">{doctor.rating_count} reviews</Typography>
                        </Box>
                      </Grid>
                    </Grid>

                    <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: "wrap" }}>
                      <Chip icon={<Psychology />} label={doctor.specialties?.[0]?.name ?? formatRole(doctor.professional_type)} size="small" />
                      <Chip icon={<LocationOn />} label={doctor.location || "Online"} size="small" variant="outlined" />
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>
            ))}
          </Grid>
        ) : null}
      </Stack>
    </Paper>
  );
}

function AdminDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const dashboardSummary = useDashboardSummary(accessToken);
  const totalUsers = dashboardSummary?.users ?? 0;
  const activeUsers = dashboardSummary?.active_users ?? 0;
  const totalAppointments = dashboardSummary?.appointments ?? 0;
  const completedAppointments = dashboardSummary?.completed_appointments ?? 0;
  const accountHealthRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const appointmentCompletionRate = dashboardSummary?.completion_rate
    ?? (totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0);
  const paymentVolume = dashboardSummary?.payment_volume_cents ?? 0;
  const platformRevenue = dashboardSummary?.platform_revenue_cents ?? 0;
  const platformFeeRate = paymentVolume > 0 ? Math.round((platformRevenue / paymentVolume) * 100) : 0;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3, xl: 4 } }}>
      <Stack spacing={3}>
        <AdminGreetingCard user={user} />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="blue" icon={<Groups />} label="Platform users" value={totalUsers.toLocaleString()} helper="Registered accounts across all roles" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="amber" icon={<Shield />} label="Verification queue" value={(dashboardSummary?.professionals_pending_verification ?? 0).toString()} helper="Professional profiles awaiting review" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="teal" icon={<CheckCircle />} label="Completed care" value={completedAppointments.toLocaleString()} helper="Appointments successfully completed" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="violet" icon={<Paid />} label="Platform revenue" value={formatFee(platformRevenue)} helper="Fees from completed payments" />
          </Grid>
        </Grid>

        <DashboardInsightsCard
          title="Platform health"
          helper="Operational signals for adoption, account health, care delivery, and revenue."
          items={[
            { label: "Active accounts", value: `${accountHealthRate}%`, helper: `${activeUsers.toLocaleString()} of ${totalUsers.toLocaleString()} accounts active.`, progress: accountHealthRate, tone: "teal" },
            { label: "30-day growth", value: (dashboardSummary?.new_users_last_30_days ?? 0).toString(), helper: "New accounts created in the last 30 days.", progress: Math.min((dashboardSummary?.new_users_last_30_days ?? 0) * 4, 100), tone: "blue" },
            { label: "Care completion", value: `${appointmentCompletionRate}%`, helper: `${completedAppointments.toLocaleString()} of ${totalAppointments.toLocaleString()} appointments completed.`, progress: appointmentCompletionRate, tone: "violet" },
            { label: "Revenue yield", value: `${platformFeeRate}%`, helper: `${formatFee(platformRevenue)} from ${formatFee(paymentVolume)} payment volume.`, progress: platformFeeRate, tone: "amber" },
          ]}
        />

        <Grid id="admin-work" container spacing={2.5} sx={{ scrollMarginTop: 92 }}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <PendingProfessionalsPanel accessToken={accessToken} />
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={3}>
              <Paper sx={{ p: 3 }}>
                <Stack spacing={2}>
                  <Typography variant="h5">Safety controls</Typography>
                  <Typography color="text.secondary">Review accounts, keep emergency resources current, and publish trusted support content.</Typography>
                  <Divider />
                  <Button variant="contained" startIcon={<ManageAccounts />}>
                    Review users
                  </Button>
                  <Button variant="outlined" startIcon={<HealthAndSafety />}>
                    Update emergency resources
                  </Button>
                </Stack>
              </Paper>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <AvailableDoctorsPanel accessToken={accessToken} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <WorkspacePanel title="Admin tasks" helper="Verification and moderation work for platform staff." icon={<AdminPanelSettings />} items={adminWorkspace} />
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}

function OrganizationDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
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
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3, xl: 4 } }}>
      <Stack spacing={3}>
        <DashboardGreetingCard
          user={user}
          eyebrow="Organization overview"
          subtitle="Coordinate members, care access, and workplace wellness from one secure workspace."
          icon={<Groups fontSize="large" />}
          highlights={[
            { value: "Organization", label: "Workspace type" },
            { value: formatRole(user.status), label: "Account status" },
          ]}
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="blue" icon={<Groups />} label="Workspaces" value={organizationCount.toString()} helper="Organizations you currently manage" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="teal" icon={<CheckCircle />} label="Active workspaces" value={activeOrganizationCount.toString()} helper="Organization environments in good standing" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="violet" icon={<Groups />} label="Team members" value={memberCount.toString()} helper="People with workspace access" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="amber" icon={<ManageAccounts />} label="Workspace managers" value={managerCount.toString()} helper="Members who can coordinate access" />
          </Grid>
        </Grid>

        <DashboardInsightsCard
          title="Workspace pulse"
          helper="A privacy-safe overview of workspace access and administration."
          items={[
            { label: "Workspace health", value: organizationCount > 0 ? `${activeOrganizationCount}/${organizationCount}` : "Not set", helper: "Active organizations in your account.", progress: organizationCount > 0 ? Math.round((activeOrganizationCount / organizationCount) * 100) : 0, tone: "teal" },
            { label: "Member access", value: memberCount.toString(), helper: "People currently connected to your workspaces.", progress: Math.min(memberCount * 5, 100), tone: "blue" },
            { label: "Manager coverage", value: `${managerCoverage}%`, helper: "Share of workspace access held by managers.", progress: managerCoverage, tone: "violet" },
            { label: "Account security", value: user.email_verified ? "Verified" : "Pending", helper: "Organization administrator identity status.", progress: user.email_verified ? 100 : 35, tone: "amber" },
          ]}
        />

        <Grid id="organization-work" container spacing={2.5} sx={{ scrollMarginTop: 92 }}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <WorkspacePanel
              title="Organization members"
              helper="Invite or remove staff members and assign roles."
              icon={<Groups />}
              items={organizationItems}
            />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <AppointmentList title="Team appointment activity" helper="Organization-level care activity without exposing private clinical notes." />
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}

function ActiveDashboard({
  role,
  user,
  accessToken,
  onUpdateProfile,
  onOpenVirtualCare,
  onOpenProfile,
}: {
  role: RoleKey;
  user: AuthUser;
  accessToken: string;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>;
  onOpenVirtualCare: () => void;
  onOpenProfile: () => void;
}) {
  if (role === "client") {
    return (
      <ClientDashboard
        user={user}
        accessToken={accessToken}
        onOpenVirtualCare={onOpenVirtualCare}
        onOpenProfile={onOpenProfile}
      />
    );
  }
  if (role === "professional") {
    if (!isApprovedProfessional(user)) return <DoctorApprovalPending user={user} accessToken={accessToken} onUpdateProfile={onUpdateProfile} />;
    return <DoctorDashboard user={user} accessToken={accessToken} />;
  }
  if (role === "organization") return <OrganizationDashboard user={user} accessToken={accessToken} />;
  return <AdminDashboard user={user} accessToken={accessToken} />;
}

function HomePageContent() {
  const router = useRouter();
  const { session, status, dashboardRole, updateProfile, logout } = useAuth();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  return (
    <AppShell
      activeRole={dashboardRole}
      userName={session?.user.full_name}
      onOpenDoctors={() => router.push("/doctors")}
      onOpenCompletedSessions={() => router.push("/sessions/completed")}
      onOpenVirtualCare={() => router.push("/virtual-care")}
      onOpenProfile={() => router.push("/profile")}
      onLogout={() => setLogoutConfirmOpen(true)}
    >
      {status === "loading" ? (
        <Container maxWidth="sm" sx={{ py: 10 }}>
          <Paper sx={{ p: 4 }}>
            <Stack spacing={2} sx={{ alignItems: "center" }}>
              <CircularProgress />
              <Typography color="text.secondary">Restoring your session...</Typography>
            </Stack>
          </Paper>
        </Container>
      ) : dashboardRole && session ? (
        <ActiveDashboard
          role={dashboardRole}
          user={session.user}
          accessToken={session.tokens.access_token}
          onUpdateProfile={updateProfile}
          onOpenVirtualCare={() => router.push("/virtual-care")}
          onOpenProfile={() => router.push("/profile")}
        />
      ) : (
        <LandingPage />
      )}

      <Dialog open={logoutConfirmOpen} onClose={() => setLogoutConfirmOpen(false)} fullWidth maxWidth="xs">
        <DialogContent>
          <Stack spacing={1}>
            <Typography variant="h5">Log out?</Typography>
            <Typography color="text.secondary">
              Are you sure you want to log out of your account?
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setLogoutConfirmOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              setLogoutConfirmOpen(false);
              void logout();
            }}
          >
            Yes, log out
          </Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}

export function HomePage() {
  return (
    <AuthProvider>
      <HomePageContent />
    </AuthProvider>
  );
}

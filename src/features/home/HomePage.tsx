"use client";

import { useEffect, useState, type ReactElement, type ReactNode } from "react";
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
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { SessionRatingDialog } from "@/src/components/SessionRatingDialog";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { adminApi, appointmentApi, dashboardApi, formatApiError, professionalApi, reviewApi, verificationApi } from "@/src/lib/api";
import {
  adminWorkspace,
  appointments,
  notifications,
  professionalWorkspace,
  roleProfiles,
  specialties,
} from "@/src/data/platform";
import { appTheme } from "@/src/theme/appTheme";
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
                    <Typography variant="h6" noWrap>{workspaceTitle}</Typography>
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
            <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid rgba(20, 33, 61, 0.08)" }}>
              <Toolbar sx={{ gap: 2, px: { xs: 1.9, sm: 2.9 }, py: 1.25 }}>
                <Box sx={{ flexGrow: 1, display: "flex" }}>
                  <BrandLogo width={148} priority />
                </Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mr: { xs: 0, sm: 1.5, md: 4 } }}>
                <Stack direction="row" spacing={1} sx={{ display: { xs: "none", md: "flex" } }}>
                  <Button color="inherit" onClick={onOpenDoctors}>
                    Doctors
                  </Button>
                  <Button color="inherit" href="#services">Services</Button>
                  <Button color="inherit" onClick={onOpenVirtualCare}>
                    Virtual Care
                  </Button>
                </Stack>
                <Button component={NextLink} href="/login" variant="contained" startIcon={<Login />}>
                  Log in
                </Button>
              </Stack>
              </Toolbar>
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

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Box sx={{ bgcolor: "primary.main", color: "white", p: { xs: 1.5, sm: 2, md: 2.5 }, pr: { xs: 7, md: 8 } }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
          <Box>
            <Typography variant="overline" sx={{ color: "secondary.main", fontWeight: 850, letterSpacing: 1.3 }}>
              Guided check-in
            </Typography>
            <Typography variant="h5" sx={{ color: "white", mt: 0.2 }}>
              Understand how you have been feeling
            </Typography>
            <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.72)", mt: 0.4 }}>
              One question at a time. About 2 minutes to complete.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            {screeningTools.map((tool) => (
              <Button
                key={tool.key}
                size="small"
                variant={tool.key === activeTool.key ? "contained" : "outlined"}
                color={tool.key === activeTool.key ? "secondary" : "inherit"}
                onClick={() => selectTool(tool.key)}
                sx={tool.key === activeTool.key ? undefined : { color: "white", borderColor: "rgba(255,255,255,0.4)" }}
              >
                {tool.title}
              </Button>
            ))}
          </Stack>
        </Stack>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, p: { xs: 1.5, sm: 2, md: 2.5 } }}>
        <Stack spacing={1.5} sx={{ height: "100%" }}>
          <Alert severity="info">
            This check-in is not a diagnosis. If you may hurt yourself or someone else, contact local emergency services or a trusted person now.
          </Alert>

          <Box>
            <Stack direction="row" sx={{ justifyContent: "space-between", mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                {showResults ? "Check-in complete" : `Question ${currentQuestionIndex + 1} of ${activeTool.questions.length}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {Math.round(progress)}%
              </Typography>
            </Stack>
            <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 8, bgcolor: "rgba(17,94,89,0.1)", "& .MuiLinearProgress-bar": { borderRadius: 8 } }} />
          </Box>

          <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
            <Grid size={{ xs: 12, md: 8 }}>
              {showResults ? (
                <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, height: "100%", display: "flex", alignItems: "center", borderRadius: 2.5 }}>
                  <Stack spacing={2.2} sx={{ width: "100%", alignItems: "flex-start" }}>
                    <Avatar sx={{ width: 58, height: 58, bgcolor: "rgba(17,94,89,0.12)", color: "primary.main" }}>
                      <CheckCircle />
                    </Avatar>
                    <Box>
                      <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 850 }}>
                        Your {activeTool.title.toLowerCase()} result
                      </Typography>
                      <Typography variant="h4" sx={{ mt: 0.4 }}>
                        {summary.label.charAt(0).toUpperCase() + summary.label.slice(1)}
                      </Typography>
                      <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
                        Your score is {summary.score} out of {summary.maxScore}. This is a starting point for a conversation, not a clinical diagnosis.
                      </Typography>
                    </Box>
                    {summary.selfHarmResponse > 0 ? (
                      <Alert severity="error" sx={{ width: "100%" }}>
                        You marked thoughts of self-harm. Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
                      </Alert>
                    ) : null}
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} sx={{ width: { xs: "100%", sm: "auto" } }}>
                      <Button
                        variant="contained"
                        startIcon={<Psychology />}
                        onClick={() => selectTool(activeTool.key === "mood" ? "anxiety" : "mood")}
                      >
                        Try the {activeTool.key === "mood" ? "anxiety" : "mood"} check
                      </Button>
                      <Button variant="outlined" onClick={() => { setShowResults(false); setCurrentQuestionIndex(0); }}>
                        Review answers
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              ) : (
                <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, height: "100%", borderRadius: 2.5 }}>
                  <Stack spacing={1.5} sx={{ height: "100%" }}>
                    <Box>
                      <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 850 }}>
                        Over the last 2 weeks
                      </Typography>
                      <Typography variant="h5" sx={{ mt: 0.5, lineHeight: 1.25 }}>
                        {currentQuestion.text}
                      </Typography>
                      <Typography color="text.secondary" sx={{ mt: 1 }}>
                        How often has this bothered you?
                      </Typography>
                    </Box>

                    <Stack spacing={0.7}>
                      {screeningOptions.map((option) => {
                        const selected = currentResponse === option.value;
                        return (
                          <Button
                            key={option.value}
                            fullWidth
                            variant={selected ? "contained" : "outlined"}
                            onClick={() => setResponse(currentQuestion.id, option.value)}
                            sx={{ justifyContent: "flex-start", px: 1.5, py: 0.85, borderRadius: 2, fontSize: 14 }}
                          >
                            <Box component="span" sx={{ width: 28, height: 28, mr: 1.5, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", bgcolor: selected ? "rgba(255,255,255,0.18)" : "rgba(17,94,89,0.08)", fontSize: 13 }}>
                              {option.value + 1}
                            </Box>
                            {option.label}
                          </Button>
                        );
                      })}
                    </Stack>

                    {currentQuestion.id === "mood-harm" && currentResponse !== undefined && currentResponse > 0 ? (
                      <Alert severity="error">
                        Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
                      </Alert>
                    ) : null}

                    <Stack direction="row" spacing={1.2} sx={{ justifyContent: "space-between", mt: "auto" }}>
                      <Button startIcon={<ArrowBack />} disabled={currentQuestionIndex === 0} onClick={goBack}>
                        Back
                      </Button>
                      <Button variant="contained" endIcon={<ArrowForward />} disabled={currentResponse === undefined} onClick={goNext}>
                        {currentQuestionIndex === activeTool.questions.length - 1 ? "See my result" : "Next question"}
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 4 }} sx={{ display: { xs: "none", md: "block" } }}>
              <Paper variant="outlined" sx={{ p: 2.5, height: "100%", borderRadius: 2.5, bgcolor: "background.default" }}>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography sx={{ fontWeight: 850 }}>Your progress</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {summary.answeredCount} of {activeTool.questions.length} questions answered
                    </Typography>
                  </Box>
                  {[
                    ["1", "Choose a check-in", activeTool.title, true],
                    ["2", "Answer the questions", `About ${activeTool.questions.length * 12} seconds`, summary.complete],
                    ["3", "Review your result", "Personalized next steps", showResults],
                  ].map(([number, title, helper, complete], index) => {
                    const active = showResults ? index === 2 : index === 1;
                    return (
                      <Stack key={String(title)} direction="row" spacing={1.5} sx={{ alignItems: "flex-start", opacity: active || complete ? 1 : 0.58 }}>
                        <Avatar sx={{ width: 34, height: 34, fontSize: 14, bgcolor: complete ? "primary.main" : active ? "secondary.main" : "rgba(20,33,61,0.1)", color: complete || active ? "white" : "text.secondary" }}>
                          {complete ? <CheckCircle sx={{ fontSize: 18 }} /> : number}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 800 }}>{title}</Typography>
                          <Typography variant="caption" color="text.secondary">{helper}</Typography>
                        </Box>
                      </Stack>
                    );
                  })}
                  <Divider />
                  <Button variant="text" color="inherit" size="small" onClick={resetActiveTool} sx={{ alignSelf: "flex-start" }}>
                    Start this check-in again
                  </Button>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Box>
    </Box>
  );
}

function VirtualCareAssistant() {
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <Box
        sx={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: { xs: 2.5, sm: 5 },
          py: { xs: 5, sm: 6 },
          textAlign: "center",
          bgcolor: "white",
        }}
      >
        <Stack spacing={2.2} sx={{ maxWidth: 720, alignItems: "center" }}>
          <BrandLogo width={170} />
          <Avatar sx={{ width: 72, height: 72, bgcolor: "rgba(17,94,89,0.12)", color: "primary.main" }}>
            <Psychology sx={{ fontSize: 38 }} />
          </Avatar>
          <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 900, letterSpacing: 3 }}>
            CARE CHECK-IN
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: "2rem", sm: "2.7rem" } }}>
            Take a moment to check in with yourself
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 650, fontSize: { xs: 16, sm: 18 }, lineHeight: 1.7 }}>
            Answer a few short questions about how you have been feeling. Your responses will help you understand your symptoms and consider the right next step.
          </Typography>
          <Button variant="contained" size="large" endIcon={<ArrowForward />} onClick={() => setStarted(true)} sx={{ minWidth: 240, mt: 1 }}>
            Start check-in
          </Button>
          <Typography variant="body2" color="text.secondary">
            Takes about 2 minutes
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <ScreeningQuestionnaire />
  );
}

function VirtualCareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      slotProps={{ backdrop: { sx: { backdropFilter: "blur(8px)", bgcolor: "rgba(8,20,24,0.68)" } } }}
      PaperProps={{
        sx: {
          height: { xs: "100dvh", sm: "min(680px, calc(100dvh - 48px))" },
          maxHeight: { xs: "100dvh", sm: "calc(100dvh - 48px)" },
          overflow: "hidden",
          borderRadius: { xs: 0, sm: 3 },
          borderTop: { sm: "6px solid #F09537" },
          bgcolor: "white",
        },
      }}
    >
      <Stack direction="row" sx={{ position: "absolute", top: 12, right: 12, zIndex: 3 }}>
        <IconButton aria-label="Close virtual care check-in" onClick={onClose} sx={{ bgcolor: "rgba(255,255,255,0.9)", color: "text.primary", "&:hover": { bgcolor: "white" } }}>
          <Close />
        </IconButton>
      </Stack>
      <DialogContent sx={{ p: 0, height: "100%", overflow: "hidden" }}>
        <VirtualCareAssistant />
      </DialogContent>
    </Dialog>
  );
}

function LandingPage() {
  return (
    <Box component="main">
      <Box
        component="section"
        sx={{
          minHeight: { xs: 505, md: 557 },
          display: "flex",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
          color: "white",
          backgroundColor: "#115E59",
          backgroundImage:
            "linear-gradient(90deg, rgba(17, 94, 89, 0.98) 0%, rgba(17, 94, 89, 0.92) 38%, rgba(17, 94, 89, 0.48) 63%, rgba(17, 94, 89, 0.08) 100%), url('/assets/landing1.png')",
          backgroundPosition: { xs: "66% center", md: "center" },
          backgroundSize: "cover",
          "&::after": {
            content: "''",
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, transparent 65%, rgba(17, 94, 89, 0.34))",
            pointerEvents: "none",
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1, py: { xs: 6, md: 7.8 } }}>
          <Stack spacing={1.8} sx={{ maxWidth: 640, textShadow: "0 2px 20px rgba(0,0,0,0.16)" }}>
            <Chip
              icon={<HealthAndSafety sx={{ color: "#F09537 !important" }} />}
              label="Private care. Real connection."
              sx={{ alignSelf: "flex-start", bgcolor: "rgba(255,255,255,0.12)", color: "white", border: "1px solid rgba(255,255,255,0.2)", backdropFilter: "blur(8px)" }}
            />
            <Typography variant="h1" sx={{ maxWidth: 610, fontSize: { xs: "2.25rem", md: "2.6rem" }, lineHeight: 1.08 }}>
              Mental healthcare that meets you where you are.
            </Typography>
            <Typography sx={{ maxWidth: 600, color: "rgba(255,255,255,0.84)", fontSize: { xs: 16, md: 17 }, lineHeight: 1.55 }}>
              Find a qualified therapist, counselor, psychologist, or psychiatrist and continue your care in one secure place.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button component={NextLink} href="/register" variant="contained" color="secondary" size="large" startIcon={<PersonSearch />} sx={{ px: 3 }}>
                Get started
              </Button>
              <Button component={NextLink} href="/login" variant="outlined" size="large" startIcon={<Login />} sx={{ px: 3, color: "white", borderColor: "rgba(255,255,255,0.62)", bgcolor: "rgba(255,255,255,0.08)", "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.14)" } }}>
                Sign in
              </Button>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1, sm: 2.5 }}>
              {["Verified professionals", "Flexible virtual sessions", "Secure follow-up"].map((item) => (
                <Stack key={item} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                  <CheckCircle sx={{ fontSize: 18, color: "#F09537" }} />
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.82)", fontWeight: 650 }}>{item}</Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: { xs: -4, md: -5 }, position: "relative", zIndex: 2 }}>
        <Grid container spacing={0.65}>
          {[
            { label: "Qualified care", value: "Verified", helper: "Professional profiles are reviewed before they appear.", icon: <Shield /> },
            { label: "Your choice", value: "4 care types", helper: "Therapy, counseling, psychology, and psychiatry.", icon: <Psychology /> },
            { label: "Wherever you are", value: "Virtual", helper: "Book and attend care from a comfortable place.", icon: <Videocam /> },
          ].map((item, index) => (
            <Grid size={{ xs: 12, md: 4 }} key={item.label}>
              <Paper
                sx={{
                  position: "relative",
                  height: "100%",
                  minHeight: { xs: 118, md: 112 },
                  overflow: "hidden",
                  p: { xs: 1.4, md: 1.55 },
                  borderRadius: 0,
                  border: "1px solid rgba(255,255,255,0.82)",
                  background: index === 1
                    ? "linear-gradient(138deg, rgba(255,255,255,0.96) 0%, rgba(255,244,226,0.82) 54%, rgba(255,255,255,0.72) 100%)"
                    : "linear-gradient(138deg, rgba(255,255,255,0.96) 0%, rgba(224,243,241,0.8) 54%, rgba(255,255,255,0.72) 100%)",
                  backdropFilter: "blur(20px) saturate(150%)",
                  WebkitBackdropFilter: "blur(20px) saturate(150%)",
                  boxShadow: "0 22px 48px rgba(20,33,61,0.13), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(17,94,89,0.08)",
                  transition: "transform 180ms ease, box-shadow 180ms ease",
                  "&::before": {
                    content: "''",
                    position: "absolute",
                    width: "72%",
                    height: "180%",
                    top: "-82%",
                    left: "-34%",
                    transform: "rotate(28deg)",
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.72), transparent)",
                    pointerEvents: "none",
                  },
                  "&::after": {
                    content: "''",
                    position: "absolute",
                    width: 112,
                    height: 112,
                    right: -44,
                    bottom: -52,
                    borderRadius: "50%",
                    bgcolor: index === 1 ? "rgba(240,149,55,0.14)" : "rgba(17,94,89,0.1)",
                    filter: "blur(2px)",
                    pointerEvents: "none",
                  },
                  "&:hover": {
                    transform: "translateY(-6px)",
                    boxShadow: "0 30px 58px rgba(20,33,61,0.18), inset 0 1px 0 white",
                  },
                }}
              >
                <Stack direction="row" spacing={1.35} sx={{ position: "relative", zIndex: 1, height: "100%", alignItems: "center" }}>
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      bgcolor: index === 1 ? "secondary.main" : "primary.main",
                      color: "white",
                      boxShadow: index === 1 ? "0 10px 22px rgba(240,149,55,0.28)" : "0 10px 22px rgba(17,94,89,0.24)",
                    }}
                  >
                    {item.icon}
                  </Avatar>
                  <Stack spacing={0.05} sx={{ minWidth: 0 }}>
                    <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 900, letterSpacing: 1, lineHeight: 1.4 }}>{item.label}</Typography>
                    <Typography variant="h5" sx={{ fontSize: "1.2rem", lineHeight: 1.25 }}>{item.value}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.78rem", lineHeight: 1.4 }}>{item.helper}</Typography>
                  </Stack>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Box id="services" component="section" sx={{ py: { xs: 9, md: 13 } }}>
        <Container maxWidth="lg">
          <Stack spacing={5}>
            <Stack spacing={1.5} sx={{ maxWidth: 720 }}>
              <Typography variant="overline" sx={{ color: "secondary.main", fontWeight: 850, letterSpacing: 1.5 }}>Care designed around you</Typography>
              <Typography variant="h2">Support for the moments that matter.</Typography>
              <Typography color="text.secondary" sx={{ fontSize: 18, lineHeight: 1.75 }}>
                From your first conversation to ongoing follow-up, the platform keeps every step simple, connected, and private.
              </Typography>
            </Stack>
            <Grid container spacing={2.5}>
              {[
                [<Psychology key="therapy" />, "Therapy & counseling", "Talk with professionals who support anxiety, depression, trauma, relationships, and everyday wellbeing."],
                [<Videocam key="virtual" />, "Virtual appointments", "Meet your provider from home with flexible session options and a clear appointment schedule."],
                [<Forum key="followup" />, "Continuous support", "Keep care moving with secure messages, reminders, and clinician-shared summaries."],
                [<Shield key="privacy" />, "Private by design", "Role-based access keeps sensitive information visible only to the people involved in your care."],
              ].map(([icon, title, description]) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={String(title)}>
                  <Paper variant="outlined" sx={{ p: 3, height: "100%", borderRadius: 2.5, transition: "transform 180ms ease, box-shadow 180ms ease", "&:hover": { transform: "translateY(-5px)", boxShadow: "0 20px 42px rgba(20,33,61,0.1)" } }}>
                    <Avatar sx={{ width: 50, height: 50, bgcolor: "rgba(17,94,89,0.1)", color: "primary.main", mb: 2.5 }}>{icon}</Avatar>
                    <Typography variant="h6">{title}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.2, lineHeight: 1.75 }}>{description}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Stack>
        </Container>
      </Box>

      <Box component="section" sx={{ bgcolor: "white", py: { xs: 9, md: 12 } }}>
        <Container maxWidth="lg">
          <Grid container spacing={{ xs: 5, md: 8 }} sx={{ alignItems: "center" }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Stack spacing={2}>
                <Typography variant="overline" sx={{ color: "secondary.main", fontWeight: 850, letterSpacing: 1.5 }}>Simple from the start</Typography>
                <Typography variant="h2">The right care in three clear steps.</Typography>
                <Typography color="text.secondary" sx={{ fontSize: 18, lineHeight: 1.75 }}>
                  You stay in control of who you see, how you meet, and what happens next.
                </Typography>
                <Button component={NextLink} href="/register" variant="contained" sx={{ alignSelf: "flex-start", mt: 1 }}>Create your account</Button>
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2}>
                {[
                  ["01", "Tell us what you need", "Create a private account and choose the kind of support you are looking for."],
                  ["02", "Choose your professional", "Compare specialty, language, location, fee, and virtual availability."],
                  ["03", "Start and continue care", "Request a session, meet securely, and keep follow-up in one place."],
                ].map(([step, title, description]) => (
                  <Paper key={step} variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
                    <Stack direction="row" spacing={2.5} sx={{ alignItems: "flex-start" }}>
                      <Avatar sx={{ bgcolor: "primary.main", fontWeight: 850 }}>{step}</Avatar>
                      <Box>
                        <Typography variant="h6">{title}</Typography>
                        <Typography color="text.secondary" sx={{ mt: 0.6, lineHeight: 1.65 }}>{description}</Typography>
                      </Box>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Box id="virtual-care" component="section" sx={{ py: { xs: 8, md: 10 } }}>
        <Container maxWidth="lg">
          <Paper sx={{ position: "relative", overflow: "hidden", bgcolor: "#115E59", color: "white", borderRadius: 3, p: { xs: 3.5, md: 6 }, boxShadow: "0 28px 65px rgba(17,94,89,0.2)" }}>
            <Box sx={{ position: "absolute", width: 260, height: 260, borderRadius: "50%", bgcolor: "rgba(240,149,55,0.13)", right: -70, top: -100 }} />
            <Grid container spacing={4} sx={{ position: "relative", alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 8 }}>
                <Stack spacing={1.5}>
                  <Typography variant="overline" sx={{ color: "#F09537", fontWeight: 850, letterSpacing: 1.5 }}>Ready when you are</Typography>
                  <Typography variant="h3" sx={{ color: "white" }}>Take the first step toward feeling better.</Typography>
                  <Typography sx={{ maxWidth: 680, color: "rgba(255,255,255,0.76)", fontSize: 17, lineHeight: 1.7 }}>
                    Create your account, explore verified professionals, and choose care that fits your life.
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Stack direction={{ xs: "column", sm: "row", md: "column" }} spacing={1.3}>
                  <Button component={NextLink} href="/register" variant="contained" color="secondary" size="large">Find a professional</Button>
                  <Button component={NextLink} href="/login" variant="outlined" size="large" sx={{ color: "white", borderColor: "rgba(255,255,255,0.5)" }}>I already have an account</Button>
                </Stack>
              </Grid>
            </Grid>
          </Paper>
        </Container>
      </Box>

      <Box component="footer" sx={{ bgcolor: "#115E59", color: "white", py: 4 }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
            <Stack direction="row" spacing={1.2} sx={{ alignItems: "center" }}>
              <Box sx={{ display: "flex", bgcolor: "white", borderRadius: 1, px: 0.75, py: 0.35 }}>
                <BrandLogo width={150} />
              </Box>
              <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.62)" }}>Secure mental healthcare, wherever you are.</Typography>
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
  };
}

function localDateTimeInputValue(value?: string | null) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return offsetDate.toISOString().slice(0, 16);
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
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [requestingDoctorId, setRequestingDoctorId] = useState<string | null>(null);
  const [requestConfirmationDoctor, setRequestConfirmationDoctor] = useState<Professional | null>(null);
  const [ratingAppointment, setRatingAppointment] = useState<BackendAppointment | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);
  const [showAllDoctors, setShowAllDoctors] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState("All specialties");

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
        setAppointments(records.map(backendAppointmentToAppointment));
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

  async function handleRequestDoctor(professional: Professional) {
    setRequestingDoctorId(professional.id);
    setRequestMessage(null);
    setAppointmentLoadError(null);

    try {
      await appointmentApi.create(accessToken, {
        professional_profile_id: professional.id,
        session_mode: professional.sessionMode === "Physical" ? "physical" : "virtual",
        client_reason: `Service request for ${professional.name}`,
      });
      const records = await appointmentApi.list(accessToken);
      setAppointments(records.map(backendAppointmentToAppointment));
      setAppointmentLoadStatus("ready");
      setRequestMessage(`Request sent to ${professional.name}.`);
      return true;
    } catch (error) {
      setRequestMessage(formatApiError(error));
      return false;
    } finally {
      setRequestingDoctorId(null);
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
      setAppointments(records.map(backendAppointmentToAppointment));
    } catch (error) {
      setRatingError(formatApiError(error));
    } finally {
      setSubmittingRating(false);
    }
  }

  const activeAppointments = appointments.filter((appointment) =>
    ["Requested", "Accepted", "Confirmed", "In progress"].includes(appointment.status),
  );
  const pendingAppointmentCount = appointments.filter((appointment) => appointment.status === "Requested").length;
  const completedAppointmentCount = appointments.filter((appointment) => appointment.status === "Completed").length;
  const nextAppointment = activeAppointments.find((appointment) => appointment.status !== "Requested") ?? activeAppointments[0] ?? null;
  const profileValues = [
    user.full_name,
    user.email,
    user.phone_number,
    user.date_of_birth,
    user.client_profile?.location,
    user.client_profile?.emergency_contact_name,
    user.client_profile?.emergency_contact_phone,
  ];
  const profileCompletion = Math.round((profileValues.filter(Boolean).length / profileValues.length) * 100);
  const totalSessionCount = dashboardSummary?.total_sessions ?? appointments.length;
  const careCompletionRate = totalSessionCount > 0
    ? Math.round(((dashboardSummary?.completed_sessions ?? completedAppointmentCount) / totalSessionCount) * 100)
    : 0;
  const careTeamSize = dashboardSummary?.care_team_size
    ?? new Set(appointments.map((appointment) => appointment.professional)).size;
  const unreadCareUpdates = (dashboardSummary?.unread_notifications ?? 0) + (dashboardSummary?.unread_messages ?? 0);
  const filteredDoctors = selectedSpecialty === "All specialties"
    ? availableDoctors
    : availableDoctors.filter((doctor) => doctor.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase()));
  const visibleDoctors = showAllDoctors ? filteredDoctors : filteredDoctors.slice(0, 3);

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3, xl: 4 } }}>
      <Stack spacing={3}>
        <DashboardGreetingCard
          user={user}
          eyebrow="Patient overview"
          subtitle="Here is what is happening with your care today."
          icon={<AccountCircle fontSize="large" />}
          highlights={[
            { value: activeAppointments.length.toString(), label: "Active appointments" },
            { value: `${profileCompletion}%`, label: "Profile complete" },
          ]}
        />
        {requestMessage ? <Alert severity={requestMessage.startsWith("Request sent") ? "success" : "error"}>{requestMessage}</Alert> : null}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="teal" icon={<CalendarMonth />} label="Upcoming care" value={activeAppointments.length.toString()} helper="Scheduled and requested sessions" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="amber" icon={<Schedule />} label="Awaiting confirmation" value={pendingAppointmentCount.toString()} helper="Pending provider responses" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="blue" icon={<CheckCircle />} label="Completed sessions" value={completedAppointmentCount.toString()} helper="Your completed care visits" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, xl: 3 }}>
            <DashboardOverviewMetric tone="violet" icon={<Psychology />} label="Available specialists" value={availableDoctors.length.toString()} helper="Professionals accepting clients" />
          </Grid>
        </Grid>

        <DashboardInsightsCard
          title="Your care pulse"
          helper="A quick view of your readiness, engagement, and unread care activity."
          items={[
            { label: "Profile readiness", value: `${profileCompletion}%`, helper: "Complete details help providers prepare.", progress: profileCompletion, tone: "teal" },
            { label: "Care follow-through", value: `${careCompletionRate}%`, helper: `${dashboardSummary?.completed_sessions ?? completedAppointmentCount} of ${totalSessionCount} sessions completed.`, progress: careCompletionRate, tone: "blue" },
            { label: "Care team", value: careTeamSize.toString(), helper: "Professionals connected through your appointments.", progress: Math.min(careTeamSize * 25, 100), tone: "violet" },
            { label: "Unread updates", value: unreadCareUpdates.toString(), helper: unreadCareUpdates === 0 ? "You are all caught up." : "Messages and notifications need attention.", progress: unreadCareUpdates === 0 ? 100 : Math.max(15, 100 - unreadCareUpdates * 12), tone: "amber" },
          ]}
        />

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Paper sx={{ p: { xs: 2.25, md: 3 }, height: "100%" }}>
              <Stack spacing={2.5}>
                <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                  <Box>
                    <Typography variant="h5">Next appointment</Typography>
                    <Typography variant="body2" color="text.secondary">Your nearest active care session</Typography>
                  </Box>
                  <Avatar sx={{ bgcolor: "rgba(240,149,55,0.14)", color: "secondary.dark" }}><CalendarMonth /></Avatar>
                </Stack>

                {appointmentLoadStatus === "loading" ? (
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 2 }}>
                    <CircularProgress size={22} />
                    <Typography color="text.secondary">Checking your care schedule...</Typography>
                  </Stack>
                ) : nextAppointment ? (
                  <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: "rgba(17,94,89,0.025)", boxShadow: "none" }}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
                      <Stack direction="row" spacing={1.75} sx={{ alignItems: "center", minWidth: 0 }}>
                        <Avatar sx={{ width: 50, height: 50, bgcolor: "primary.main" }}>{initialsForName(nextAppointment.professional)}</Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                            <Typography sx={{ fontWeight: 800 }}>{nextAppointment.professional}</Typography>
                            <Chip label={nextAppointment.status} color={statusColor(nextAppointment.status)} size="small" />
                          </Stack>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {nextAppointment.time} · {nextAppointment.mode} session
                          </Typography>
                          <Typography variant="body2" color="text.secondary">{nextAppointment.reason}</Typography>
                        </Box>
                      </Stack>
                      {nextAppointment.meetingUrl ? (
                        <Button variant="contained" startIcon={<Videocam />} href={nextAppointment.meetingUrl} target="_blank" rel="noreferrer">
                          Join session
                        </Button>
                      ) : (
                        <Chip icon={<Shield />} label="Secure appointment" variant="outlined" color="primary" />
                      )}
                    </Stack>
                  </Paper>
                ) : (
                  <Paper variant="outlined" sx={{ p: 3, textAlign: "center", borderStyle: "dashed", boxShadow: "none" }}>
                    <Avatar sx={{ mx: "auto", mb: 1.5, bgcolor: "rgba(17,94,89,0.1)", color: "primary.main" }}><CalendarMonth /></Avatar>
                    <Typography sx={{ fontWeight: 800 }}>No upcoming appointment</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>Choose a professional when you are ready to begin.</Typography>
                    <Button variant="contained" startIcon={<PersonSearch />} onClick={() => document.getElementById("care-professionals")?.scrollIntoView({ behavior: "smooth" })}>
                      Find a professional
                    </Button>
                  </Paper>
                )}
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Paper sx={{ p: { xs: 2.25, md: 3 }, height: "100%" }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h5">Quick actions</Typography>
                  <Typography variant="body2" color="text.secondary">Manage the next step in your care</Typography>
                </Box>
                <Button fullWidth variant="contained" startIcon={<CalendarMonth />} onClick={() => document.getElementById("care-professionals")?.scrollIntoView({ behavior: "smooth" })} sx={{ justifyContent: "flex-start", px: 2 }}>
                  Book an appointment
                </Button>
                <Button fullWidth variant="outlined" startIcon={<AutoAwesome />} onClick={onOpenVirtualCare} sx={{ justifyContent: "flex-start", px: 2 }}>
                  Start wellness check-in
                </Button>
                <Button fullWidth variant="outlined" startIcon={<AccountCircle />} onClick={onOpenProfile} sx={{ justifyContent: "flex-start", px: 2 }}>
                  Review health profile
                </Button>
                <Divider />
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
                  <Shield sx={{ color: "primary.main", fontSize: 20, mt: 0.2 }} />
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    Your account and care activity are protected in your secure care workspace.
                  </Typography>
                </Stack>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        <Box id="care-professionals" sx={{ scrollMarginTop: 92 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between", mb: 2 }}>
            <Box>
              <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 850, letterSpacing: 1.2 }}>Care team</Typography>
              <Typography variant="h4">Find the right professional</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>Review verified providers currently accepting appointments.</Typography>
            </Box>
            {filteredDoctors.length > 3 ? (
              <Button variant="outlined" endIcon={<ArrowForward />} onClick={() => setShowAllDoctors((current) => !current)}>
                {showAllDoctors ? "Show fewer" : `View all ${filteredDoctors.length}`}
              </Button>
            ) : null}
          </Stack>

          <Paper sx={{ p: 2, mb: 2.5, boxShadow: "none" }}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip
                icon={<Search />}
                label="All specialties"
                color={selectedSpecialty === "All specialties" ? "primary" : "default"}
                variant={selectedSpecialty === "All specialties" ? "filled" : "outlined"}
                onClick={() => {
                  setSelectedSpecialty("All specialties");
                  setShowAllDoctors(false);
                }}
              />
              {specialties.map((specialty) => (
                <Chip
                  key={specialty}
                  label={specialty}
                  color={selectedSpecialty === specialty ? "primary" : "default"}
                  variant={selectedSpecialty === specialty ? "filled" : "outlined"}
                  onClick={() => {
                    setSelectedSpecialty(specialty);
                    setShowAllDoctors(false);
                  }}
                />
              ))}
            </Stack>
          </Paper>

          <Grid container spacing={2.5}>
          {doctorLoadStatus === "loading" ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                  <CircularProgress size={24} />
                  <Typography color="text.secondary">Loading available doctors...</Typography>
                </Stack>
              </Paper>
            </Grid>
          ) : null}

          {doctorLoadStatus === "error" ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3 }}>
                <Typography color="error">{doctorLoadError}</Typography>
              </Paper>
            </Grid>
          ) : null}

          {doctorLoadStatus === "ready" && availableDoctors.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3 }}>
                <Typography color="text.secondary">No doctors are available right now.</Typography>
              </Paper>
            </Grid>
          ) : null}

          {doctorLoadStatus === "ready" && availableDoctors.length > 0 && filteredDoctors.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Paper variant="outlined" sx={{ p: 3, textAlign: "center", boxShadow: "none" }}>
                <Typography sx={{ fontWeight: 750 }}>No available professionals match {selectedSpecialty}.</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Try another specialty or view all professionals.</Typography>
              </Paper>
            </Grid>
          ) : null}

          {visibleDoctors.map((professional) => (
            <Grid size={{ xs: 12, md: 4 }} key={professional.id}>
              <ProfessionalCard
                professional={professional}
                onRequest={(selectedProfessional) => {
                  setRequestMessage(null);
                  setRequestConfirmationDoctor(selectedProfessional);
                }}
                requesting={requestingDoctorId === professional.id}
              />
            </Grid>
          ))}
          </Grid>
        </Box>

        <Grid id="appointments" container spacing={2.5} sx={{ scrollMarginTop: 92 }}>
          <Grid size={{ xs: 12, lg: 8 }}>
            {appointmentLoadStatus === "error" ? <Alert severity="error" sx={{ mb: 2 }}>{appointmentLoadError}</Alert> : null}
            <AppointmentList
              title="Appointments and requests"
              helper={appointmentLoadStatus === "loading" ? "Loading your care history..." : "Track requested, confirmed, and completed sessions."}
              items={appointments}
              emptyText="You do not have any appointments yet."
            />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Paper sx={{ p: 3, height: "100%" }}>
              <Stack spacing={2.25}>
                <Box>
                  <Typography variant="h5">Your care journey</Typography>
                  <Typography variant="body2" color="text.secondary">A clear view of your progress through care.</Typography>
                </Box>
                {[
                  { label: "Care account created", complete: true, helper: user.email_verified ? "Identity verified" : "Email verification pending" },
                  { label: "Professional selected", complete: appointments.length > 0, helper: appointments.length > 0 ? "Connected through an appointment" : "Choose from available specialists" },
                  { label: "Session completed", complete: completedAppointmentCount > 0, helper: completedAppointmentCount > 0 ? `${completedAppointmentCount} completed` : "No completed sessions yet" },
                  { label: "Care summary shared", complete: false, helper: "Shared by your provider after care" },
                ].map((step, index) => (
                  <Stack key={step.label} direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                    <Avatar sx={{ width: 32, height: 32, fontSize: 14, bgcolor: step.complete ? "primary.main" : "rgba(20,33,61,0.08)", color: step.complete ? "white" : "text.secondary" }}>
                      {step.complete ? <CheckCircle sx={{ fontSize: 18 }} /> : index + 1}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 800 }}>{step.label}</Typography>
                      <Typography variant="caption" color="text.secondary">{step.helper}</Typography>
                    </Box>
                  </Stack>
                ))}
                <Divider />
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                  Clinical notes remain private. Only summaries intentionally shared by your provider appear in your patient workspace.
                </Typography>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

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
                <Typography variant="h5">Confirm service request</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.65 }}>
                  Are you sure you want to request the services of{" "}
                  <Box component="span" sx={{ color: "text.primary", fontWeight: 850 }}>
                    {requestConfirmationDoctor?.name}
                  </Box>
                  ?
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
                    const requested = await handleRequestDoctor(requestConfirmationDoctor);
                    if (requested) setRequestConfirmationDoctor(null);
                  }}
                >
                  {requestingDoctorId ? "Sending request..." : "Confirm request"}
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
}: {
  title: string;
  helper: string;
  items?: Appointment[];
  emptyText?: string;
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
                </Stack>
                <Chip label={appointment.status} color={statusColor(appointment.status)} sx={{ alignSelf: "flex-start" }} />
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
  const [scheduledStartsAt, setScheduledStartsAt] = useState<Record<string, string>>({});
  const [scheduleFormError, setScheduleFormError] = useState<string | null>(null);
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
    setScheduledStartsAt((current) => ({
      ...current,
      [appointment.id]: current[appointment.id] ?? localDateTimeInputValue(appointment.starts_at),
    }));
  }

  async function handleAcceptRequest(appointment: BackendAppointment) {
    const scheduledValue = scheduledStartsAt[appointment.id];
    const scheduledDate = scheduledValue ? new Date(scheduledValue) : null;

    if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) {
      setScheduleFormError("Please enter a valid date and time for the live session.");
      return;
    }

    if (scheduledDate.getTime() < Date.now() + 30 * 60 * 1000) {
      setScheduleFormError("Please schedule the live session at least 30 minutes from now.");
      return;
    }

    setActingAppointmentId(appointment.id);
    setActionMessage(null);
    setScheduleFormError(null);

    try {
      await appointmentApi.accept(accessToken, appointment.id, scheduledDate.toISOString());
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

  const activeAppointments = requestedAppointments.filter((appointment) =>
    ["pending_payment", "confirmed", "in_progress"].includes(appointment.status),
  );
  const clearedAppointments = requestedAppointments.filter((appointment) =>
    ["completed", "declined", "cancelled_by_client", "cancelled_by_professional", "no_show"].includes(appointment.status),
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
                    const canClear = appointment.status === "confirmed" || appointment.status === "in_progress";
                    const isActing = actingAppointmentId === appointment.id;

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
                              {displayAppointment.meetingUrl ? (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  startIcon={<Videocam />}
                                  href={displayAppointment.meetingUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  sx={{ alignSelf: "flex-start", mt: 0.5 }}
                                >
                                  Open live session
                                </Button>
                              ) : null}
                            </Box>
                            <Chip label={displayAppointment.status} color={statusColor(displayAppointment.status)} sx={{ alignSelf: "flex-start" }} />
                          </Stack>

                          {canRespond ? (
                            <Stack spacing={1.5}>
                              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                                <Button
                                  size="small"
                                  variant="contained"
                                  startIcon={<CheckCircle />}
                                  disabled={isActing}
                                  onClick={() => openScheduleDialog(appointment)}
                                >
                                  Accept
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
                          </Box>
                          <Chip label={displayAppointment.status} color={statusColor(displayAppointment.status)} sx={{ alignSelf: "flex-start" }} />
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
                        <Typography variant="h5">Schedule live session</Typography>
                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          Pick the date and time for {schedulingAppointment.client.name}. A live session link will be created automatically.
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

                    <TextField
                      label="Session date and time"
                      type="datetime-local"
                      value={scheduledStartsAt[schedulingAppointment.id] ?? ""}
                      onChange={(event) => {
                        setScheduleFormError(null);
                        setScheduledStartsAt((current) => ({
                          ...current,
                          [schedulingAppointment.id]: event.target.value,
                        }));
                      }}
                      InputLabelProps={{ shrink: true }}
                      autoFocus
                    />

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
                        {actingAppointmentId === schedulingAppointment.id ? "Scheduling..." : "Schedule and accept"}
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
  const [virtualCareOpen, setVirtualCareOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  return (
    <AppShell
      activeRole={dashboardRole}
      userName={session?.user.full_name}
      onOpenDoctors={() => router.push("/doctors")}
      onOpenCompletedSessions={() => router.push("/sessions/completed")}
      onOpenVirtualCare={() => setVirtualCareOpen(true)}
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
          onOpenVirtualCare={() => setVirtualCareOpen(true)}
          onOpenProfile={() => router.push("/profile")}
        />
      ) : (
        <LandingPage />
      )}

      <VirtualCareDialog open={virtualCareOpen} onClose={() => setVirtualCareOpen(false)} />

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

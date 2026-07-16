"use client";

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  AccountCircle,
  AdminPanelSettings,
  AssignmentTurnedIn,
  AutoAwesome,
  Badge,
  CalendarMonth,
  CameraAlt,
  CheckCircle,
  Close,
  DeleteOutline,
  Email,
  Forum,
  Groups,
  HealthAndSafety,
  Home,
  ImageSearch,
  Language,
  Login,
  LocationOn,
  ManageAccounts,
  Notifications,
  Paid,
  Phone,
  PersonSearch,
  Psychology,
  RateReview,
  Schedule,
  Search,
  Shield,
  UploadFile,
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
  FormControlLabel,
  Grid,
  IconButton,
  Paper,
  CircularProgress,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import { ProfessionalCard } from "@/src/components/ProfessionalCard";
import { AuthPanel } from "@/src/features/auth/AuthPanel";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { adminApi, appointmentApi, formatApiError, professionalApi, verificationApi } from "@/src/lib/api";
import {
  adminWorkspace,
  appointments,
  notifications,
  professionalWorkspace,
  roleProfiles,
  specialties,
} from "@/src/data/platform";
import { appTheme } from "@/src/theme/appTheme";
import type { AuthSession, AuthUser, BackendAppointment, BackendAppointmentStatus, PendingProfessionalApplication, ProfessionalProfile, UpdateProfilePayload } from "@/src/types/auth";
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

function AppShell({
  activeRole,
  userName,
  onOpenAuth,
  onOpenDoctors,
  onOpenVirtualCare,
  onOpenProfile,
  onLogout,
  children,
}: {
  activeRole: RoleKey | null;
  userName?: string;
  onOpenAuth: () => void;
  onOpenDoctors: () => void;
  onOpenVirtualCare: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid rgba(20, 33, 61, 0.08)" }}>
          <Toolbar sx={{ gap: 2, px: { xs: 1.9, sm: 2.9 }, py: 0.6 }}>
            <Avatar sx={{ bgcolor: "primary.main" }}>
              <HealthAndSafety />
            </Avatar>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              M-Hospital
            </Typography>
            {activeRole ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Button variant="outlined" startIcon={<AutoAwesome />} onClick={onOpenVirtualCare} sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                  Virtual Care AI
                </Button>
                <Chip
                  icon={roleIcons[activeRole]}
                  label={userName ?? roleProfiles.find((role) => role.key === activeRole)?.label}
                  onClick={onOpenProfile}
                  sx={{ cursor: "pointer" }}
                />
                <Button variant="outlined" onClick={onLogout}>
                  Log out
                </Button>
              </Stack>
            ) : (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Stack direction="row" spacing={1} sx={{ display: { xs: "none", md: "flex" } }}>
                  <Button color="inherit" onClick={onOpenDoctors}>
                    Doctors
                  </Button>
                  <Button color="inherit">Services</Button>
                  <Button color="inherit" onClick={onOpenVirtualCare}>
                    Virtual Care
                  </Button>
                </Stack>
                <Button variant="contained" startIcon={<Login />} onClick={onOpenAuth}>
                  Log in
                </Button>
              </Stack>
            )}
          </Toolbar>
        </AppBar>
        {children}
      </Box>
    </ThemeProvider>
  );
}

type CareSearchResult = {
  title: string;
  description: string;
  url: string;
};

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

const careSearchSources: CareSearchResult[] = [
  {
    title: "World Health Organization",
    description: "Plain-language mental health information and public health guidance.",
    url: "https://www.who.int/health-topics/mental-health",
  },
  {
    title: "National Institute of Mental Health",
    description: "Research-backed explainers for symptoms, treatments, and when to seek help.",
    url: "https://www.nimh.nih.gov/health",
  },
  {
    title: "M-Hospital doctors",
    description: "Book a virtual appointment when symptoms need personal clinical support.",
    url: "#virtual-care",
  },
];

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

function buildCareSearchAnswer(query: string, hasImage: boolean) {
  const normalized = query.toLowerCase();
  const topic = query.trim() || (hasImage ? "the image you shared" : "your concern");
  const points = [
    `I searched for care guidance related to ${topic}. Based on the available context, start by noting what changed, when it started, and whether symptoms are getting better or worse.`,
    "For mental health concerns, gentle immediate steps include slowing your breathing, drinking water, moving to a safer or quieter place, and contacting someone you trust.",
    "If there is chest pain, trouble breathing, heavy bleeding, loss of consciousness, sudden weakness, confusion, or thoughts of self-harm, seek emergency help now instead of waiting for an online answer.",
  ];

  if (normalized.includes("stress") || normalized.includes("anxiety") || normalized.includes("panic")) {
    points.splice(1, 0, "Anxiety and panic symptoms can feel intense. Try a short grounding exercise, reduce stimulants, and book a clinician if this is new, frequent, or disrupting daily life.");
  }

  if (normalized.includes("depress") || normalized.includes("sad") || normalized.includes("hopeless")) {
    points.splice(1, 0, "Low mood that lasts, affects sleep or appetite, or includes hopeless thoughts deserves support from a mental health professional.");
  }

  if (hasImage) {
    points.splice(1, 0, "I can include the uploaded or captured image as context, but a clinician should review rashes, injuries, swelling, wounds, or medication labels before decisions are made.");
  }

  return points;
}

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

function ScreeningQuestionnaire({
  onUseSummary,
}: {
  onUseSummary: (summary: string) => void;
}) {
  const [activeToolKey, setActiveToolKey] = useState<ScreeningToolKey>("mood");
  const [responses, setResponses] = useState<Record<ScreeningToolKey, Record<string, number>>>({
    mood: {},
    anxiety: {},
  });
  const activeTool = screeningTools.find((tool) => tool.key === activeToolKey) ?? screeningTools[0];
  const activeResponses = responses[activeTool.key];
  const summary = buildScreeningSummary(activeTool, activeResponses);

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
  }

  function useSummaryInSearch() {
    onUseSummary(
      `${activeTool.title}: ${summary.score}/${summary.maxScore}, ${summary.label}. Please explain what this screening means and what next steps I should consider.`,
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}>
          <Box>
            <Typography sx={{ fontWeight: 850 }}>Structured mental health screening</Typography>
            <Typography variant="body2" color="text.secondary">
              Answer quick screening questions, then send the score into the AI care search.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            {screeningTools.map((tool) => (
              <Button
                key={tool.key}
                size="small"
                variant={tool.key === activeTool.key ? "contained" : "outlined"}
                onClick={() => setActiveToolKey(tool.key)}
              >
                {tool.title}
              </Button>
            ))}
          </Stack>
        </Stack>

        <Alert severity="info">
          This screening is not a diagnosis. If you may hurt yourself or someone else, seek emergency help or contact a trusted person now.
        </Alert>

        <Box>
          <Typography sx={{ fontWeight: 800 }}>{activeTool.title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {activeTool.helper}
          </Typography>
        </Box>

        <Stack spacing={1.5}>
          {activeTool.questions.map((question, index) => (
            <Paper key={question.id} variant="outlined" sx={{ p: 1.5 }}>
              <Stack spacing={1}>
                <Typography sx={{ fontWeight: 750 }}>
                  {index + 1}. {question.text}
                </Typography>
                <RadioGroup
                  row
                  value={activeResponses[question.id] ?? ""}
                  onChange={(event) => setResponse(question.id, Number(event.target.value))}
                >
                  {screeningOptions.map((option) => (
                    <FormControlLabel
                      key={option.value}
                      value={option.value}
                      control={<Radio size="small" />}
                      label={<Typography variant="body2">{option.label}</Typography>}
                    />
                  ))}
                </RadioGroup>
              </Stack>
            </Paper>
          ))}
        </Stack>

        <Paper variant="outlined" sx={{ p: 2, bgcolor: "background.default" }}>
          <Stack spacing={1.5}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}>
              <Box>
                <Typography sx={{ fontWeight: 850 }}>
                  Score: {summary.score}/{summary.maxScore}
                </Typography>
                <Typography color="text.secondary">
                  {summary.complete ? summary.label : `${summary.answeredCount}/${activeTool.questions.length} answered`}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Button variant="outlined" size="small" onClick={resetActiveTool}>
                  Reset
                </Button>
                <Button variant="contained" size="small" startIcon={<CheckCircle />} disabled={!summary.complete} onClick={useSummaryInSearch}>
                  Use in chat
                </Button>
              </Stack>
            </Stack>
            {summary.selfHarmResponse > 0 ? (
              <Alert severity="error">
                You marked thoughts of self-harm. Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
              </Alert>
            ) : null}
          </Stack>
        </Paper>
      </Stack>
    </Paper>
  );
}

function VirtualCareAssistant({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  function handleImageFile(file: File) {
    setImageName(file.name);
    setImagePreview(URL.createObjectURL(file));
    setAnswer(null);
  }

  async function startCamera() {
    setCameraError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraOpen(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError("Camera access was blocked or is unavailable on this device.");
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setImagePreview(canvas.toDataURL("image/jpeg", 0.86));
    setImageName("Camera photo");
    setAnswer(null);
    stopCamera();
  }

  function handleSearch() {
    if (!query.trim() && !imagePreview) return;

    setSearching(true);
    window.setTimeout(() => {
      setAnswer(buildCareSearchAnswer(query, Boolean(imagePreview)));
      setSearching(false);
    }, 650);
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: compact ? 2.5 : 3 }, bgcolor: "background.paper" }}>
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <AutoAwesome />
          </Avatar>
          <Box>
            <Typography variant={compact ? "h5" : "h4"}>AI care search</Typography>
            <Typography color="text.secondary">Search symptoms, complete a screening, upload an image, or use your camera for guided next steps.</Typography>
          </Box>
        </Stack>

        <TextField
          label="What do you need help with?"
          placeholder="Example: I feel anxious at night, what can I do?"
          multiline
          minRows={compact ? 3 : 4}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAnswer(null);
          }}
        />

        <ScreeningQuestionnaire
          onUseSummary={(summary) => {
            setQuery((current) => (current.trim() ? `${current.trim()}\n\n${summary}` : summary));
            setAnswer(null);
          }}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button variant="outlined" startIcon={<UploadFile />} onClick={() => fileInputRef.current?.click()}>
            Upload image
          </Button>
          <Button variant="outlined" startIcon={<CameraAlt />} onClick={cameraOpen ? stopCamera : startCamera}>
            {cameraOpen ? "Close camera" : "Open camera"}
          </Button>
          <Button variant="contained" startIcon={searching ? <CircularProgress size={18} color="inherit" /> : <Search />} disabled={searching || (!query.trim() && !imagePreview)} onClick={handleSearch}>
            {searching ? "Searching..." : "Search care guidance"}
          </Button>
        </Stack>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleImageFile(file);
            event.target.value = "";
          }}
        />

        {cameraError ? <Alert severity="warning">{cameraError}</Alert> : null}

        {cameraOpen ? (
          <Paper variant="outlined" sx={{ p: 1.5 }}>
            <Stack spacing={1.5}>
              <Box component="video" ref={videoRef} autoPlay playsInline muted sx={{ width: "100%", maxHeight: 340, borderRadius: 1, bgcolor: "black", objectFit: "cover" }} />
              <Button variant="contained" startIcon={<ImageSearch />} onClick={capturePhoto}>
                Use this photo
              </Button>
            </Stack>
          </Paper>
        ) : null}

        {imagePreview ? (
          <Paper variant="outlined" sx={{ p: 1.5 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { xs: "flex-start", sm: "center" } }}>
              <Box component="img" src={imagePreview} alt={imageName ?? "Uploaded care context"} sx={{ width: 104, height: 78, borderRadius: 1, objectFit: "cover", bgcolor: "background.default" }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 750, overflowWrap: "anywhere" }}>{imageName}</Typography>
                <Typography variant="body2" color="text.secondary">Image added as context for the care search.</Typography>
              </Box>
              <IconButton
                aria-label="Remove image"
                onClick={() => {
                  setImagePreview(null);
                  setImageName(null);
                  setAnswer(null);
                }}
              >
                <DeleteOutline />
              </IconButton>
            </Stack>
          </Paper>
        ) : null}

        {answer ? (
          <Stack spacing={2}>
            <Alert severity="info">This is general guidance, not a diagnosis. For urgent symptoms or safety risk, contact local emergency services immediately.</Alert>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={1.25}>
                <Typography sx={{ fontWeight: 800 }}>Care response</Typography>
                {answer.map((point) => (
                  <Typography key={point} color="text.secondary" sx={{ lineHeight: 1.65 }}>
                    {point}
                  </Typography>
                ))}
              </Stack>
            </Paper>
            <Grid container spacing={1.5}>
              {careSearchSources.map((source) => (
                <Grid size={{ xs: 12, md: 4 }} key={source.title}>
                  <Paper variant="outlined" sx={{ p: 2, height: "100%" }}>
                    <Typography sx={{ fontWeight: 800 }}>{source.title}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ my: 1, lineHeight: 1.55 }}>
                      {source.description}
                    </Typography>
                    <Button size="small" href={source.url} target={source.url.startsWith("http") ? "_blank" : undefined} rel={source.url.startsWith("http") ? "noreferrer" : undefined}>
                      Open source
                    </Button>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Stack>
        ) : null}
      </Stack>
    </Paper>
  );
}

function VirtualCareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" sx={{ position: "absolute", top: 8, right: 8, zIndex: 2 }}>
        <IconButton aria-label="Close AI care search" onClick={onClose}>
          <Close />
        </IconButton>
      </Stack>
      <DialogContent sx={{ p: { xs: 2, md: 3 }, pt: { xs: 6, md: 3 } }}>
        <VirtualCareAssistant />
      </DialogContent>
    </Dialog>
  );
}

function LandingPage({
  onOpenAuth,
}: {
  onOpenAuth: (mode: "login" | "register") => void;
}) {
  return (
    <Box component="main">
      <Box
        sx={{
          minHeight: { xs: 430, md: 520 },
          display: "flex",
          alignItems: "center",
          color: "white",
          backgroundColor: "#14213d",
          backgroundImage:
            "linear-gradient(90deg, rgba(0, 70, 77, 0.7) 0%, rgba(20, 33, 61, 0.36) 48%, rgba(20, 33, 61, 0.08) 100%), url('https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1800&q=85')",
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
          <Stack spacing={3} sx={{ maxWidth: 720, textShadow: "0 2px 18px rgba(0,0,0,0.32)" }}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip icon={<Home sx={{ color: "secondary.main" }} />} label="Home" sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
              <Chip label="Services" sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
              <Chip label="Virtual Care" sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
            </Stack>
            <Typography variant="h1">Your Mental Health Care</Typography>
            <Typography variant="h5" sx={{ color: "rgba(255,255,255,0.84)", lineHeight: 1.55 }}>
              Connect with qualified mental health professionals from wherever you are, with simple booking and secure follow-up support.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button variant="contained" color="secondary" size="large" startIcon={<PersonSearch />} onClick={() => onOpenAuth("register")}>
                Find a professional
              </Button>
              <Button variant="outlined" size="large" startIcon={<Psychology />} href="#virtual-care" sx={{ color: "white", borderColor: "rgba(255,255,255,0.75)", bgcolor: "rgba(255,255,255,0.08)" }}>
                Browse services
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12 }}>
            <Stack spacing={2.5}>
              <Typography variant="h3">M-Hospital Virtual Services</Typography>
              <Typography variant="h5" sx={{ color: "text.secondary" }}>
                What is virtual mental health care?
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: 18, lineHeight: 1.75 }}>
                It is a simpler way to reach a therapist, counselor, psychiatrist, or wellness support team without first travelling to a clinic. Clients can choose a provider, request a session, and continue care through secure messages and shared summaries.
              </Typography>
              <Divider />
              <Typography variant="h5">Benefits of M-Hospital Virtual Care</Typography>
              <Grid container spacing={2}>
                {[
                  ["Access sooner", "Find available professionals by specialty, language, location, and session mode."],
                  ["Care that continues", "Keep appointments, reminders, messages, and shared care summaries in one place."],
                  ["Role-based privacy", "Clients, doctors, organizations, and admins each see the workspace meant for them."],
                ].map(([title, description]) => (
                  <Grid size={{ xs: 12, md: 4 }} key={title}>
                    <Paper variant="outlined" sx={{ p: 2, height: "100%" }}>
                      <Typography sx={{ fontWeight: 800 }}>{title}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.6 }}>
                        {description}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Stack>
          </Grid>
        </Grid>
      </Container>

      <Box id="virtual-care" sx={{ bgcolor: "white", py: { xs: 4, md: 5 } }}>
        <Container maxWidth="lg">
          <Stack spacing={3}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
              <Box>
                <Typography variant="h3">Virtual Care Services</Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  Select a service after signing in as a client.
                </Typography>
              </Box>
              <Button variant="outlined" startIcon={<Videocam />} onClick={() => onOpenAuth("register")}>
                Connect to experts
              </Button>
            </Stack>
            <Grid container spacing={2}>
              {["Therapy sessions", "Psychiatry review", "Family counseling", "Wellness check-ins"].map((service) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={service}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography sx={{ fontWeight: 800 }}>{service}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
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
      <Avatar sx={{ width: 34, height: 34, bgcolor: "rgba(0, 109, 119, 0.1)", color: "primary.main" }}>{icon}</Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 750, overflowWrap: "anywhere" }}>{value || "Not provided"}</Typography>
      </Box>
    </Stack>
  );
}

function UserProfileDialog({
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
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Stack spacing={1.5}>
                        <Box>
                          <Typography sx={{ fontWeight: 800 }}>Availability</Typography>
                          <Typography variant="body2" color="text.secondary">
                            This status is shown to clients.
                          </Typography>
                        </Box>
                        {availabilityError ? <Alert severity="error">{availabilityError}</Alert> : null}
                        <RadioGroup
                          row
                          value={professionalProfile.accepting_clients ? "available" : "unavailable"}
                          onChange={(_, value) => handleDoctorAvailabilityChange(value === "available")}
                        >
                          <FormControlLabel value="available" control={<Radio />} label="Available" disabled={availabilitySaving} />
                          <FormControlLabel value="unavailable" control={<Radio />} label="Not available" disabled={availabilitySaving} />
                        </RadioGroup>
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

function DashboardHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
      <Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1 }}>
          <Avatar sx={{ bgcolor: "primary.main" }}>{icon}</Avatar>
          <Typography variant="h3">{title}</Typography>
        </Stack>
        <Typography color="text.secondary" sx={{ maxWidth: 760, fontSize: 18, lineHeight: 1.6 }}>
          {description}
        </Typography>
      </Box>
      <Button variant="contained" startIcon={<Notifications />}>
        Notifications
      </Button>
    </Stack>
  );
}

function ClientGreetingCard({ user, availableDoctorCount }: { user: AuthUser; availableDoctorCount: number }) {
  return (
    <Paper
      sx={{
        p: { xs: 2.5, md: 3.5 },
        overflow: "hidden",
        color: "white",
        bgcolor: "#006d77",
        background:
          "linear-gradient(135deg, rgba(0,109,119,0.98), rgba(20,33,61,0.94))",
      }}
    >
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: "white", color: "primary.main" }}>
            <AccountCircle fontSize="large" />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <GreetingTypography user={user} />
            <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 0.75 }}>
              Your care space is ready.
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Chip label={`${availableDoctorCount} available ${availableDoctorCount === 1 ? "doctor" : "doctors"}`} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={user.email_verified ? "Email verified" : "Email not verified"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={formatRole(user.status)} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
        </Stack>
      </Stack>
    </Paper>
  );
}

function DoctorGreetingCard({ user, requestedAppointmentCount }: { user: AuthUser; requestedAppointmentCount: number }) {
  const profile = user.professional_profile;

  return (
    <Paper
      sx={{
        p: { xs: 2.5, md: 3.5 },
        overflow: "hidden",
        color: "white",
        bgcolor: "#006d77",
        background:
          "linear-gradient(135deg, rgba(0,109,119,0.98), rgba(20,33,61,0.94))",
      }}
    >
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: "white", color: "primary.main" }}>
            <Psychology fontSize="large" />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <GreetingTypography user={user} />
            <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 0.75 }}>
              Your doctor workspace is ready.
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Chip label={`${requestedAppointmentCount} active ${requestedAppointmentCount === 1 ? "request" : "requests"}`} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={profile?.accepting_clients ? "Available" : "Not available"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={profile ? formatRole(profile.professional_type) : "Doctor"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={profile ? formatRole(profile.verification_status) : formatRole(user.status)} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
        </Stack>
      </Stack>
    </Paper>
  );
}

function AdminGreetingCard({ user }: { user: AuthUser }) {
  return (
    <Paper
      sx={{
        p: { xs: 2.5, md: 3.5 },
        overflow: "hidden",
        color: "white",
        bgcolor: "#006d77",
        background:
          "linear-gradient(135deg, rgba(0,109,119,0.98), rgba(20,33,61,0.94))",
      }}
    >
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between" }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: "white", color: "primary.main" }}>
            <AdminPanelSettings fontSize="large" />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <GreetingTypography user={user} />
            <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 0.75 }}>
              Your {user.role === "super_admin" ? "super admin" : "admin"} control room is ready.
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Chip label={user.role === "super_admin" ? "Super admin" : "Admin"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label="Doctor approvals" sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={user.email_verified ? "Email verified" : "Email not verified"} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
          <Chip label={formatRole(user.status)} sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "white" }} />
        </Stack>
      </Stack>
    </Paper>
  );
}

function DoctorsDirectoryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [doctors, setDoctors] = useState<Professional[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let active = true;

    async function loadDoctors() {
      setStatus("loading");
      setError(null);

      try {
        const profiles = await professionalApi.list();
        if (!active) return;
        setDoctors(profiles.map(professionalProfileToCard));
        setStatus("ready");
      } catch (nextError) {
        if (!active) return;
        setError(formatApiError(nextError));
        setStatus("error");
      }
    }

    loadDoctors();

    return () => {
      active = false;
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <Stack direction="row" sx={{ position: "absolute", top: 8, right: 8, zIndex: 2 }}>
        <IconButton aria-label="Close doctors list" onClick={onClose}>
          <Close />
        </IconButton>
      </Stack>
      <DialogContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
        <Stack spacing={3}>
          <Box sx={{ pr: 5 }}>
            <Typography variant="h4">Registered doctors</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.75 }}>
              Browse doctors currently registered on M-Hospital.
            </Typography>
          </Box>

          {status === "loading" ? (
            <Paper sx={{ p: 3 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <CircularProgress size={24} />
                <Typography color="text.secondary">Loading registered doctors...</Typography>
              </Stack>
            </Paper>
          ) : null}

          {status === "error" ? <Alert severity="error">{error}</Alert> : null}

          {status === "ready" && doctors.length === 0 ? (
            <Paper sx={{ p: 3 }}>
              <Typography color="text.secondary">No doctors are registered yet.</Typography>
            </Paper>
          ) : null}

          {doctors.length > 0 ? (
            <Grid container spacing={2}>
              {doctors.map((doctor) => (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} key={doctor.name}>
                  <ProfessionalCard professional={doctor} showBookingDetails={false} />
                </Grid>
              ))}
            </Grid>
          ) : null}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

function ClientDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  const [availableDoctors, setAvailableDoctors] = useState<Professional[]>([]);
  const [doctorLoadStatus, setDoctorLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [doctorLoadError, setDoctorLoadError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentLoadStatus, setAppointmentLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [appointmentLoadError, setAppointmentLoadError] = useState<string | null>(null);
  const [requestingDoctorId, setRequestingDoctorId] = useState<string | null>(null);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAvailableDoctors() {
      setDoctorLoadStatus("loading");
      setDoctorLoadError(null);

      try {
        const profiles = await professionalApi.list();
        if (!active) return;
        setAvailableDoctors(profiles.map(professionalProfileToCard));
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
    } catch (error) {
      setRequestMessage(formatApiError(error));
    } finally {
      setRequestingDoctorId(null);
    }
  }

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={4}>
        <ClientGreetingCard user={user} availableDoctorCount={availableDoctors.length} />
        {requestMessage ? <Alert severity={requestMessage.startsWith("Request sent") ? "success" : "error"}>{requestMessage}</Alert> : null}
        <Paper sx={{ p: 2 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip icon={<Search />} label="All specialties" color="primary" />
            {specialties.map((specialty) => (
              <Chip key={specialty} label={specialty} />
            ))}
          </Stack>
        </Paper>
        <Grid container spacing={3}>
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

          {availableDoctors.map((professional) => (
            <Grid size={{ xs: 12, md: 4 }} key={professional.id}>
              <ProfessionalCard
                professional={professional}
                onRequest={handleRequestDoctor}
                requesting={requestingDoctorId === professional.id}
              />
            </Grid>
          ))}
        </Grid>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            {appointmentLoadStatus === "error" ? <Alert severity="error" sx={{ mb: 2 }}>{appointmentLoadError}</Alert> : null}
            <AppointmentList
              title="My appointments"
              helper={appointmentLoadStatus === "loading" ? "Loading your requests..." : "Requests and confirmed care sessions for the signed-in client."}
              items={appointments}
              emptyText="You do not have any appointments yet."
            />
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Paper sx={{ p: 3, height: "100%" }}>
              <Stack spacing={2}>
                <Typography variant="h5">Care summary</Typography>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography sx={{ fontWeight: 750 }}>Shared treatment plan</Typography>
                  <Typography color="text.secondary">After a completed appointment, doctors can share client-safe summaries here.</Typography>
                </Paper>
                <Button variant="outlined" startIcon={<Forum />}>
                  Message my doctor
                </Button>
                <Button variant="outlined" startIcon={<RateReview />}>
                  Review completed session
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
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
    <Paper sx={{ p: 3, height: "100%" }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box>
            <Typography variant="h5">{title}</Typography>
            <Typography color="text.secondary">{helper}</Typography>
          </Box>
          <Avatar sx={{ bgcolor: "primary.main" }}>{icon}</Avatar>
        </Stack>
        <Stack spacing={1.5}>
          {items.map((item) => (
            <Paper key={item.title} variant="outlined" sx={{ p: 2 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Avatar sx={{ bgcolor: "rgba(0, 109, 119, 0.1)", color: "primary.main" }}>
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
  const schedulingAppointment = requestedAppointments.find((appointment) => appointment.id === schedulingAppointmentId) ?? null;
  const decliningAppointment = requestedAppointments.find((appointment) => appointment.id === decliningAppointmentId) ?? null;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={4}>
        <DoctorGreetingCard user={user} requestedAppointmentCount={activeRequestCount} />
        <Grid container spacing={3}>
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
            bgcolor: "#006d77",
            background: "linear-gradient(135deg, rgba(0,109,119,0.98), rgba(20,33,61,0.94))",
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

function AvailableDoctorsPanel() {
  const [doctors, setDoctors] = useState<Professional[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setStatus("loading");
      setError(null);

      try {
        const profiles = await professionalApi.list();
        if (!active) return;
        setDoctors(profiles.map(professionalProfileToCard).filter((doctor) => doctor.acceptingClients));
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
  }, []);

  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box>
            <Typography variant="h5">Available doctors</Typography>
            <Typography color="text.secondary">Doctors currently visible for client booking.</Typography>
          </Box>
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <PersonSearch />
          </Avatar>
        </Stack>

        {status === "loading" ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <CircularProgress size={20} />
            <Typography color="text.secondary">Loading available doctors...</Typography>
          </Stack>
        ) : null}

        {status === "error" ? <Alert severity="error">{error}</Alert> : null}

        {status === "ready" && doctors.length === 0 ? (
          <Alert severity="info">No doctors are available for booking right now.</Alert>
        ) : null}

        {doctors.length > 0 ? (
          <Paper variant="outlined" sx={{ overflow: "hidden" }}>
            <Stack divider={<Divider />}>
              {doctors.map((doctor) => (
                <Stack
                  key={doctor.id}
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                  sx={{ p: 2, alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
                    <Avatar sx={{ bgcolor: "primary.main" }}>{doctor.initials}</Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 800 }} noWrap>
                        {doctor.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {doctor.title} · {doctor.specialty}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", justifyContent: { xs: "flex-start", sm: "flex-end" } }}>
                    <Chip icon={<LocationOn />} label={doctor.location} size="small" />
                    <Chip icon={<Language />} label={doctor.languages.join(", ")} size="small" />
                    <Chip label={doctor.sessionMode} size="small" />
                    <Chip label={doctor.fee} size="small" />
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </Paper>
        ) : null}
      </Stack>
    </Paper>
  );
}

function AdminDashboard({ user, accessToken }: { user: AuthUser; accessToken: string }) {
  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={4}>
        <AdminGreetingCard user={user} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <PendingProfessionalsPanel accessToken={accessToken} />
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={3}>
              {user.role === "super_admin" ? <AvailableDoctorsPanel /> : null}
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
            <WorkspacePanel title="Admin tasks" helper="Verification and moderation work for platform staff." icon={<AdminPanelSettings />} items={adminWorkspace} />
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}

function OrganizationDashboard() {
  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={4}>
        <DashboardHeader icon={<Groups />} title="Organization dashboard" description="Manage members, session credits, and team wellness access." />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <WorkspacePanel
              title="Organization members"
              helper="Invite or remove staff members and assign roles."
              icon={<Groups />}
              items={[
                { title: "HR lead", description: "Can coordinate employee care access.", meta: "Admin" },
                { title: "Wellness team", description: "Can view session credit usage.", meta: "Member" },
                { title: "Session credits", description: "Available credits for employee bookings.", meta: "32 left" },
              ]}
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
}: {
  role: RoleKey;
  user: AuthUser;
  accessToken: string;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>;
}) {
  if (role === "client") return <ClientDashboard user={user} accessToken={accessToken} />;
  if (role === "professional") {
    if (!isApprovedProfessional(user)) return <DoctorApprovalPending user={user} accessToken={accessToken} onUpdateProfile={onUpdateProfile} />;
    return <DoctorDashboard user={user} accessToken={accessToken} />;
  }
  if (role === "organization") return <OrganizationDashboard />;
  return <AdminDashboard user={user} accessToken={accessToken} />;
}

function HomePageContent() {
  const { session, status, dashboardRole, updateProfile, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [profileOpen, setProfileOpen] = useState(false);
  const [doctorsOpen, setDoctorsOpen] = useState(false);
  const [virtualCareOpen, setVirtualCareOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  function openAuth(mode: "login" | "register" = "login") {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  return (
    <AppShell
      activeRole={dashboardRole}
      userName={session?.user.full_name}
      onOpenAuth={() => openAuth("login")}
      onOpenDoctors={() => setDoctorsOpen(true)}
      onOpenVirtualCare={() => setVirtualCareOpen(true)}
      onOpenProfile={() => setProfileOpen(true)}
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
        <ActiveDashboard role={dashboardRole} user={session.user} accessToken={session.tokens.access_token} onUpdateProfile={updateProfile} />
      ) : (
        <LandingPage onOpenAuth={openAuth} />
      )}

      <Dialog
        open={authOpen && !dashboardRole}
        onClose={() => setAuthOpen(false)}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            overflow: "hidden",
            borderRadius: 2,
            boxShadow: "0 24px 70px rgba(20, 33, 61, 0.22)",
          },
        }}
      >
        <Stack direction="row" sx={{ position: "absolute", top: 8, right: 8, zIndex: 2 }}>
          <IconButton aria-label="Close login dialog" onClick={() => setAuthOpen(false)}>
            <Close />
          </IconButton>
        </Stack>
        <DialogContent sx={{ p: 0 }}>
          <AuthPanel key={authMode} initialMode={authMode} />
        </DialogContent>
      </Dialog>

      <UserProfileDialog
        open={profileOpen && Boolean(dashboardRole)}
        user={session?.user ?? null}
        onClose={() => setProfileOpen(false)}
        onDoctorAvailabilityChange={(available) => updateProfile({ profile: { accepting_clients: available } }).then(() => undefined)}
      />
      <DoctorsDirectoryDialog open={doctorsOpen} onClose={() => setDoctorsOpen(false)} />
      <VirtualCareDialog open={virtualCareOpen} onClose={() => setVirtualCareOpen(false)} />

      <Dialog open={logoutConfirmOpen} onClose={() => setLogoutConfirmOpen(false)} fullWidth maxWidth="xs">
        <DialogContent>
          <Stack spacing={1}>
            <Typography variant="h5">Log out?</Typography>
            <Typography color="text.secondary">
              Are you sure you want to log out of M-Hospital?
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

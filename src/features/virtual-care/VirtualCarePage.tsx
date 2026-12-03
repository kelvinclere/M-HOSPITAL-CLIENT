"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ArrowBack, ArrowForward, CheckRounded, SelfImprovementOutlined } from "@mui/icons-material";
import { Alert, Box, Button, LinearProgress, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { AppProviders, SiteFrame } from "@/src/components/AppShell";
import { IconBadge, PageContainer } from "@/src/components/ui-kit";
import { tokens } from "@/src/theme/appTheme";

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
  { value: 2, label: "More than half the days" },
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

const crisisNote = "This check-in is not a diagnosis. If you may hurt yourself or someone else, contact local emergency services or a trusted person now.";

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

  const otherTool = activeTool.key === "mood" ? "anxiety" : "mood";

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Box>
          <Typography component="h1" variant="h3">
            Guided check-in
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            One question at a time. About 2 minutes.
          </Typography>
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={activeTool.key}
          onChange={(_, value: ScreeningToolKey | null) => value && selectTool(value)}
          aria-label="Choose a check-in"
          sx={{
            bgcolor: tokens.surface,
            "& .MuiToggleButton-root": { textTransform: "none", px: 2, fontWeight: 500, color: "text.secondary", borderColor: tokens.borderStrong },
            "& .Mui-selected": { color: `${tokens.brandDark} !important`, bgcolor: `${tokens.brandSoft} !important`, fontWeight: 600 },
          }}
        >
          {screeningTools.map((tool) => (
            <ToggleButton key={tool.key} value={tool.key}>
              {tool.title}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      <Box>
        <Stack direction="row" sx={{ justifyContent: "space-between", mb: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {showResults ? "Check-in complete" : `Question ${currentQuestionIndex + 1} of ${activeTool.questions.length}`}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
            {Math.round(progress)}%
          </Typography>
        </Stack>
        <LinearProgress variant="determinate" value={progress} />
      </Box>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, boxShadow: tokens.shadowSm }}>
        {showResults ? (
          <Stack spacing={3}>
            <Box>
              <Typography variant="overline" sx={{ color: "text.secondary" }}>
                Your {activeTool.title.toLowerCase()} result
              </Typography>
              <Typography variant="h3" sx={{ mt: 0.5 }}>
                {summary.label.charAt(0).toUpperCase() + summary.label.slice(1)}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                You scored {summary.score} out of {summary.maxScore}. This is a starting point for a conversation, not a clinical diagnosis.
              </Typography>
            </Box>
            <Box>
              <LinearProgress
                variant="determinate"
                value={summary.maxScore ? (summary.score / summary.maxScore) * 100 : 0}
                color={summary.selfHarmResponse > 0 ? "error" : "primary"}
                sx={{ height: 8 }}
              />
              <Stack direction="row" sx={{ justifyContent: "space-between", mt: 0.75 }}>
                <Typography variant="caption" color="text.secondary">Minimal</Typography>
                <Typography variant="caption" color="text.secondary">Severe</Typography>
              </Stack>
            </Box>
            {summary.selfHarmResponse > 0 ? (
              <Alert severity="error">
                You marked thoughts of self-harm. Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
              </Alert>
            ) : null}
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <Button variant="contained" component={NextLink} href="/doctors">
                Talk to a professional
              </Button>
              <Button variant="outlined" onClick={() => selectTool(otherTool)}>
                Try the {otherTool} check
              </Button>
              <Button
                color="inherit"
                onClick={() => {
                  setShowResults(false);
                  setCurrentQuestionIndex(0);
                }}
              >
                Review answers
              </Button>
            </Stack>
          </Stack>
        ) : (
          <Stack spacing={3}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Over the last 2 weeks, how often have you been bothered by:
              </Typography>
              <Typography variant="h4" sx={{ mt: 1, fontSize: { xs: "1.2rem", sm: "1.375rem" } }}>
                {currentQuestion.text}
              </Typography>
            </Box>

            <Stack spacing={1} role="radiogroup" aria-label={currentQuestion.text}>
              {screeningOptions.map((option) => {
                const selected = currentResponse === option.value;
                return (
                  <Box
                    key={option.value}
                    component="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setResponse(currentQuestion.id, option.value)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      width: "100%",
                      px: 2,
                      py: 1.5,
                      font: "inherit",
                      fontSize: 15,
                      fontWeight: selected ? 600 : 400,
                      textAlign: "left",
                      cursor: "pointer",
                      borderRadius: 2,
                      color: "text.primary",
                      bgcolor: selected ? tokens.brandSoft : tokens.surface,
                      border: `1px solid ${selected ? tokens.brand : tokens.borderStrong}`,
                      transition: "border-color 120ms ease, background-color 120ms ease",
                      "&:hover": { borderColor: selected ? tokens.brand : "#98A2B3" },
                      "&:focus-visible": { outline: `2px solid ${tokens.brand}`, outlineOffset: 2 },
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        width: 18,
                        height: 18,
                        flexShrink: 0,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        border: selected ? 0 : `1.5px solid ${tokens.borderStrong}`,
                        bgcolor: selected ? tokens.brand : "transparent",
                        color: "white",
                      }}
                    >
                      {selected ? <CheckRounded sx={{ fontSize: 13 }} /> : null}
                    </Box>
                    {option.label}
                  </Box>
                );
              })}
            </Stack>

            {currentQuestion.id === "mood-harm" && currentResponse !== undefined && currentResponse > 0 ? (
              <Alert severity="error">
                Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
              </Alert>
            ) : null}

            <Stack direction="row" spacing={1.25} sx={{ justifyContent: "space-between", alignItems: "center", pt: 1, borderTop: `1px solid ${tokens.border}` }}>
              <Button color="inherit" startIcon={<ArrowBack />} disabled={currentQuestionIndex === 0} onClick={goBack} sx={{ mt: 2 }}>
                Back
              </Button>
              <Button variant="contained" endIcon={<ArrowForward />} disabled={currentResponse === undefined} onClick={goNext} sx={{ mt: 2 }}>
                {currentQuestionIndex === activeTool.questions.length - 1 ? "See my result" : "Next"}
              </Button>
            </Stack>
          </Stack>
        )}
      </Paper>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 520 }}>
          {crisisNote}
        </Typography>
        <Button size="small" color="inherit" onClick={resetActiveTool}>
          Start over
        </Button>
      </Stack>
    </Stack>
  );
}

function VirtualCareContent() {
  const [started, setStarted] = useState(false);

  return (
    <PageContainer maxWidth={760}>
      {started ? (
        <ScreeningQuestionnaire />
      ) : (
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 6 }, textAlign: "center", boxShadow: tokens.shadowSm, mt: { md: 4 } }}>
          <Stack spacing={2.5} sx={{ alignItems: "center", maxWidth: 480, mx: "auto" }}>
            <IconBadge size={48}>
              <SelfImprovementOutlined />
            </IconBadge>
            <Box>
              <Typography component="h1" variant="h2" sx={{ fontSize: { xs: "1.625rem", sm: "2rem" } }}>
                Take a moment to check in
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.5 }}>
                Answer a few short questions about how you have been feeling. Your answers help you understand your symptoms and consider the right next step.
              </Typography>
            </Box>
            <Button variant="contained" size="large" endIcon={<ArrowForward />} onClick={() => setStarted(true)}>
              Start check-in
            </Button>
            <Typography variant="caption" color="text.secondary">
              Takes about 2 minutes · Your answers are not stored
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ pt: 2, borderTop: `1px solid ${tokens.border}` }}>
              {crisisNote}
            </Typography>
          </Stack>
        </Paper>
      )}
    </PageContainer>
  );
}

export function VirtualCarePage() {
  return (
    <AppProviders>
      <SiteFrame>
        <VirtualCareContent />
      </SiteFrame>
    </AppProviders>
  );
}

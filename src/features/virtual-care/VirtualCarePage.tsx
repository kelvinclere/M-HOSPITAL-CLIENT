"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { SiteFrame } from "@/src/components/AppShell";
import { IconBadge, Notice, PageContainer, SegmentedFilter } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Progress } from "@/src/components/ui/progress";
import { cn } from "@/src/lib/utils";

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold md:text-[28px] md:leading-9">Guided check-in</h1>
          <p className="mt-1 text-muted-foreground">One question at a time. About 2 minutes.</p>
        </div>
        <SegmentedFilter
          label="Choose a check-in"
          value={activeTool.key}
          onChange={selectTool}
          options={screeningTools.map((tool) => ({ value: tool.key, label: tool.title }))}
          className="bg-card"
        />
      </div>

      <div>
        <div className="mb-2 flex justify-between text-sm text-muted-foreground">
          <span>{showResults ? "Check-in complete" : `Question ${currentQuestionIndex + 1} of ${activeTool.questions.length}`}</span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-1.5 bg-slate-100" />
      </div>

      <div className="rounded-xl border bg-card p-5 shadow-xs sm:p-8">
        {showResults ? (
          <div className="flex flex-col gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Your {activeTool.title.toLowerCase()} result</p>
              <h2 className="mt-1 text-2xl font-semibold">{summary.label.charAt(0).toUpperCase() + summary.label.slice(1)}</h2>
              <p className="mt-2 text-muted-foreground">
                You scored {summary.score} out of {summary.maxScore}. This is a starting point for a conversation, not a clinical diagnosis.
              </p>
            </div>
            <div>
              <Progress
                value={summary.maxScore ? (summary.score / summary.maxScore) * 100 : 0}
                className={cn("h-2 bg-slate-100", summary.selfHarmResponse > 0 && "[&>[data-slot=progress-indicator]]:bg-destructive")}
              />
              <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                <span>Minimal</span>
                <span>Severe</span>
              </div>
            </div>
            {summary.selfHarmResponse > 0 ? (
              <Notice severity="error">
                You marked thoughts of self-harm. Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
              </Notice>
            ) : null}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button asChild>
                <NextLink href="/doctors">Talk to a professional</NextLink>
              </Button>
              <Button variant="outline" onClick={() => selectTool(otherTool)}>
                Try the {otherTool} check
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowResults(false);
                  setCurrentQuestionIndex(0);
                }}
              >
                Review answers
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Over the last 2 weeks, how often have you been bothered by:</p>
              <h2 className="mt-2 text-xl font-semibold sm:text-[22px]">{currentQuestion.text}</h2>
            </div>

            <div role="radiogroup" aria-label={currentQuestion.text} className="flex flex-col gap-2">
              {screeningOptions.map((option) => {
                const selected = currentResponse === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setResponse(currentQuestion.id, option.value)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      selected ? "border-primary bg-accent font-semibold" : "border-input bg-card hover:border-slate-400",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-[18px] shrink-0 place-items-center rounded-full text-white",
                        selected ? "bg-primary" : "border-[1.5px] border-input",
                      )}
                    >
                      {selected ? <Check className="size-3" strokeWidth={3} /> : null}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>

            {currentQuestion.id === "mood-harm" && currentResponse !== undefined && currentResponse > 0 ? (
              <Notice severity="error">
                Please seek urgent support now, contact local emergency services, or reach someone you trust immediately.
              </Notice>
            ) : null}

            <div className="flex items-center justify-between gap-2.5 border-t pt-4">
              <Button variant="ghost" disabled={currentQuestionIndex === 0} onClick={goBack}>
                <ArrowLeft />
                Back
              </Button>
              <Button disabled={currentResponse === undefined} onClick={goNext}>
                {currentQuestionIndex === activeTool.questions.length - 1 ? "See my result" : "Next"}
                <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <p className="max-w-[520px] text-xs text-muted-foreground">{crisisNote}</p>
        <Button size="sm" variant="ghost" onClick={resetActiveTool}>
          Start over
        </Button>
      </div>
    </div>
  );
}

function VirtualCareContent() {
  const [started, setStarted] = useState(false);

  return (
    <PageContainer className="max-w-[760px]">
      {started ? (
        <ScreeningQuestionnaire />
      ) : (
        <div className="rounded-xl border bg-card p-6 text-center shadow-xs sm:p-12 md:mt-8">
          <div className="mx-auto flex max-w-[480px] flex-col items-center gap-5">
            <IconBadge size="xl">
              <Sparkles />
            </IconBadge>
            <div>
              <h1 className="text-[26px] font-semibold sm:text-[32px]">Take a moment to check in</h1>
              <p className="mt-3 text-muted-foreground">
                Answer a few short questions about how you have been feeling. Your answers help you understand your symptoms and consider the right next step.
              </p>
            </div>
            <Button size="lg" onClick={() => setStarted(true)}>
              Start check-in
              <ArrowRight />
            </Button>
            <p className="text-xs text-muted-foreground">Takes about 2 minutes · Your answers are not stored</p>
            <p className="border-t pt-4 text-xs text-muted-foreground">{crisisNote}</p>
          </div>
        </div>
      )}
    </PageContainer>
  );
}

export function VirtualCarePage() {
  return (
      <SiteFrame>
        <VirtualCareContent />
      </SiteFrame>
  );
}

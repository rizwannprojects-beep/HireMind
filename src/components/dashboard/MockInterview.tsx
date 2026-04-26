import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MessageSquare, Mic, MicOff, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { listInterviews, startInterviewSession, submitInterviewAnswer, type Interview } from "@/services/interviews";

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

const roleOptions = [
  { value: "Frontend Developer", label: "Frontend Developer" },
  { value: "Backend Developer", label: "Backend Developer" },
  { value: "Product Designer", label: "Product Designer" },
  { value: "Data Analyst", label: "Data Analyst" },
];

const experienceOptions = ["Entry level", "Mid level", "Senior", "Lead"];

type FeedbackItem = { question: string; answer: string; feedback: string; score: number };

function asQuestions(value: Interview["questions"]) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asFeedback(value: Interview["feedback"]) {
  return Array.isArray(value) ? (value as FeedbackItem[]) : [];
}

export function MockInterview() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState(profile?.target_role || "Frontend Developer");
  const [experienceLevel, setExperienceLevel] = useState(profile?.experience_level || "Mid level");
  const [answer, setAnswer] = useState("");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (profile?.target_role) setSelectedRole(profile.target_role);
    if (profile?.experience_level) setExperienceLevel(profile.experience_level);
  }, [profile?.experience_level, profile?.target_role]);

  const { data: interviews = [], isLoading } = useQuery({
    queryKey: ["interviews"],
    queryFn: () => listInterviews(),
    enabled: Boolean(user),
  });

  const activeInterview = useMemo(
    () => interviews.find((item) => item.status === "in_progress") ?? null,
    [interviews],
  );
  const interviewHistory = useMemo(() => interviews.filter((item) => item.status === "completed").slice(0, 4), [interviews]);
  const currentQuestion = activeInterview ? asQuestions(activeInterview.questions)[activeInterview.current_question_index] : null;
  const feedback = activeInterview ? asFeedback(activeInterview.feedback) : [];
  const voiceSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("You need to sign in before starting an interview.");
      return startInterviewSession({ userId: user.id, role: selectedRole, experienceLevel });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["interviews"] });
      toast.success("Interview started", { description: "Your first question is ready." });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not start interview.");
    },
  });

  const answerMutation = useMutation({
    mutationFn: async () => {
      if (!activeInterview) throw new Error("Start an interview first.");
      if (!answer.trim()) throw new Error("Add an answer before submitting.");
      return submitInterviewAnswer(activeInterview, answer.trim());
    },
    onSuccess: (updated) => {
      setAnswer("");
      queryClient.setQueryData<Interview[]>(["interviews"], (current = []) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      queryClient.invalidateQueries({ queryKey: ["interviews"] });
      toast.success(updated.status === "completed" ? "Interview completed" : "Answer scored", {
        description: updated.status === "completed" ? `Overall score: ${updated.overall_score ?? 0}/100.` : "Next question unlocked.",
      });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not score answer.");
    },
  });

  const toggleVoice = () => {
    if (!voiceSupported) {
      toast.error("Voice input is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) {
        setAnswer((prev) => (prev ? `${prev} ${transcript}`.trim() : transcript));
      }
    };
    recognition.onerror = (event) => {
      toast.error(`Voice input error: ${event.error}`);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return (
    <div className="space-y-6">
      <section className="glass rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Sparkles className="h-3.5 w-3.5" />
              AI mock interview
            </div>
            <div>
              <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">Practice one question at a time</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                Start a realistic interview session, answer with text or browser voice input, and get immediate feedback plus a score for every response.
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:w-[36rem]">
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="bg-card/60"><SelectValue /></SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={experienceLevel} onValueChange={setExperienceLevel}>
              <SelectTrigger className="bg-card/60"><SelectValue /></SelectTrigger>
              <SelectContent>
                {experienceOptions.map((level) => (
                  <SelectItem key={level} value={level}>{level}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" onClick={() => startMutation.mutate()} disabled={startMutation.isPending || Boolean(activeInterview)}>
              {startMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
              {activeInterview ? "Session live" : "Start interview"}
            </Button>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="glass h-80 animate-pulse rounded-[2rem] border border-border/60" />
      ) : activeInterview ? (
        <section className="grid gap-6 xl:grid-cols-[0.72fr_0.28fr]">
          <div className="glass rounded-[2rem] border border-border/60 p-5 shadow-card md:p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-primary">Live session</p>
                <h3 className="mt-2 font-heading text-2xl font-semibold text-foreground">{activeInterview.title}</h3>
              </div>
              <span className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-sm text-muted-foreground">
                Question {Math.min(activeInterview.current_question_index + 1, asQuestions(activeInterview.questions).length)} / {asQuestions(activeInterview.questions).length}
              </span>
            </div>

            <div className="space-y-4">
              {feedback.map((item, index) => (
                <div key={`${item.question}-${index}`} className="space-y-3 rounded-[1.5rem] border border-border/60 bg-card/40 p-4">
                  <div className="max-w-[90%] rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm leading-6 text-foreground">
                    <p className="text-xs uppercase tracking-[0.18em] text-primary">Question</p>
                    <p className="mt-2">{item.question}</p>
                  </div>
                  <div className="ml-auto max-w-[90%] rounded-2xl border border-border/60 bg-card/70 px-4 py-3 text-sm leading-6 text-foreground">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Your answer</p>
                    <p className="mt-2 whitespace-pre-wrap">{item.answer}</p>
                  </div>
                  <div className="max-w-[90%] rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm leading-6 text-foreground">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-accent">AI feedback</p>
                      <span className="rounded-full border border-border/60 bg-card/70 px-2.5 py-1 text-xs font-medium text-foreground">{item.score}/100</span>
                    </div>
                    <p className="mt-2">{item.feedback}</p>
                  </div>
                </div>
              ))}

              {currentQuestion ? (
                <div className="rounded-[1.5rem] border border-border/60 bg-card/50 p-5 shadow-card">
                  <p className="text-xs uppercase tracking-[0.18em] text-primary">Current question</p>
                  <p className="mt-3 text-base leading-7 text-foreground">{currentQuestion}</p>
                  <div className="mt-5 space-y-4">
                    <Textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={6} placeholder="Structure your answer with context, actions, and outcomes." />
                    <div className="flex flex-wrap items-center gap-3">
                      <Button type="button" variant="outline" className="rounded-xl bg-card/60" onClick={toggleVoice}>
                        {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        {isListening ? "Stop voice" : "Use voice"}
                      </Button>
                      <Button className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" onClick={() => answerMutation.mutate()} disabled={answerMutation.isPending}>
                        {answerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                        Submit answer
                      </Button>
                      {!voiceSupported ? <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Voice input unavailable in this browser</span> : null}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-[1.5rem] border border-border/60 bg-card/50 p-6 text-center shadow-card">
                  <p className="font-heading text-2xl font-semibold text-foreground">Interview complete</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">You finished the session. Start another role-specific interview anytime.</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <aside className="glass rounded-[1.75rem] border border-border/60 p-5 shadow-card">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Session score</p>
              <p className="mt-3 font-heading text-5xl font-semibold text-foreground">{activeInterview.overall_score ?? 0}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Average score across submitted answers in this session.</p>
            </aside>
            <aside className="glass rounded-[1.75rem] border border-border/60 p-5 shadow-card">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Completed interviews</p>
              <div className="mt-4 space-y-3">
                {interviewHistory.length ? interviewHistory.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-border/60 bg-card/40 p-4">
                    <p className="font-medium text-foreground">{item.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.overall_score ?? 0}/100 overall</p>
                  </div>
                )) : <p className="text-sm leading-6 text-muted-foreground">Complete a session to build interview history.</p>}
              </div>
            </aside>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={MessageSquare}
          title="No interview in progress"
          description="Choose a role and experience level above, then start a guided interview with feedback and per-answer scoring."
        />
      )}
    </div>
  );
}

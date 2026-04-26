import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2, Sparkles, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { listResumes, uploadAndAnalyzeResume, type Resume } from "@/services/resumes";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ScoreRing } from "@/components/dashboard/ScoreRing";
import { cn } from "@/lib/utils";

export function ResumeAnalyzer() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ["resumes"],
    queryFn: () => listResumes(),
    enabled: Boolean(user),
  });

  const latestResume = resumes[0] ?? null;

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error("You need to be signed in to analyze a resume.");
      if (file.type !== "application/pdf") throw new Error("Please upload a PDF resume.");
      if (file.size > 20 * 1024 * 1024) throw new Error("Resume files must be smaller than 20MB.");
      return uploadAndAnalyzeResume({ file, userId: user.id, targetRole: profile?.target_role ?? null });
    },
    onSuccess: (resume) => {
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume analyzed", { description: `${resume.title} is ready to review.` });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Resume analysis failed.");
    },
  });

  const keywordBadges = useMemo(() => latestResume?.missing_keywords ?? [], [latestResume]);
  const strengths = latestResume?.strengths ?? [];
  const weaknesses = latestResume?.weaknesses ?? [];
  const improvementTips = latestResume?.improvement_tips ?? [];

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    uploadMutation.mutate(file);
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div className="space-y-6">
      <section className="glass overflow-hidden rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Sparkles className="h-3.5 w-3.5" />
              AI resume analyzer
            </div>
            <div>
              <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">Ship a resume that clears ATS filters</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                Upload your PDF, extract the real text, and get structured scoring, missing keywords, and improvement guidance tailored to your target role.
              </p>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={openPicker}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openPicker();
                }
              }}
              onDragEnter={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setDragActive(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                handleFiles(event.dataTransfer.files);
              }}
              className={cn(
                "group relative overflow-hidden rounded-[1.75rem] border border-dashed p-8 transition-all",
                dragActive ? "border-primary bg-primary/8 shadow-elevated" : "border-border/60 bg-card/40 hover:border-primary/60 hover:bg-card/70",
              )}
            >
              <div className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.12),transparent_55%)]" />
              <div className="relative flex flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-border/60 bg-gradient-panel shadow-card">
                  <UploadCloud className="h-8 w-8 text-primary" />
                </div>
                <p className="font-medium text-foreground">Drag and drop your PDF resume</p>
                <p className="mt-2 text-sm text-muted-foreground">or click to browse. Private upload, live text extraction, instant ATS analysis.</p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <Button type="button" className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" disabled={uploadMutation.isPending}>
                    {uploadMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                    Upload resume
                  </Button>
                  <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">PDF only · max 20MB</span>
                </div>
              </div>
              <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={(event) => handleFiles(event.target.files)} />
            </div>
          </div>

          <div className="glass rounded-[1.75rem] border border-border/60 p-6 shadow-card">
            {latestResume ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-primary">Latest analysis</p>
                    <h3 className="mt-2 font-heading text-2xl font-semibold text-foreground">{latestResume.title}</h3>
                  </div>
                  <ScoreRing score={latestResume.ats_score ?? 0} size={144} strokeWidth={10} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <MetricCard label="Strengths" value={String(strengths.length)} help="Signals that already read strongly." />
                  <MetricCard label="Keywords missing" value={String(keywordBadges.length)} help="Terms to weave into the resume." />
                </div>
                <div className="rounded-2xl border border-border/60 bg-card/40 p-4">
                  <p className="text-sm font-medium text-foreground">Analysis status</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {latestResume.analysis_status === "completed" ? "Complete — your ATS report is ready." : latestResume.analysis_status === "failed" ? "Analysis failed — try a cleaner PDF export." : "Processing — stay here while we finish scoring."}
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="No resume analyzed yet"
                description="Upload your first resume to unlock ATS scoring, keyword gaps, and concrete edits you can make immediately."
              />
            )}
          </div>
        </div>
      </section>

      {uploadMutation.isPending ? (
        <section className="glass rounded-[1.75rem] border border-border/60 p-6 shadow-card">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border/60 bg-gradient-panel shadow-card">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
            <div className="space-y-2">
              <p className="font-medium text-foreground">Analyzing your resume</p>
              <p className="text-sm text-muted-foreground">Extracting text, matching ATS signals, and generating actionable edits.</p>
            </div>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-1/2 animate-shimmer rounded-full bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--accent)),hsl(var(--primary)))] bg-[length:200%_100%]" />
          </div>
        </section>
      ) : null}

      {latestResume ? (
        <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-6">
            <Panel title="Missing keywords" description="Add the terms recruiters and ATS systems are expecting.">
              <div className="flex flex-wrap gap-2">
                {keywordBadges.length ? keywordBadges.map((item) => <Tag key={item}>{item}</Tag>) : <MutedText text="No critical keyword gaps detected." />}
              </div>
            </Panel>
            <Panel title="Improvement tips" description="The fastest edits to raise your score.">
              <List items={improvementTips} fallback="No improvement tips available yet." />
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="What already works" description="Keep these strengths prominent in your next version.">
              <List items={strengths} fallback="No strengths detected yet." tone="success" />
            </Panel>
            <Panel title="Weak points to fix" description="Areas that may weaken ATS performance or recruiter clarity.">
              <List items={weaknesses} fallback="No weaknesses detected yet." tone="warning" />
            </Panel>
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-2xl font-semibold text-foreground">Recent uploads</h3>
            <p className="text-sm text-muted-foreground">Your latest resume analyses, stored privately in your workspace.</p>
          </div>
        </div>
        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="glass h-32 animate-pulse rounded-[1.5rem] border border-border/60" />
            ))}
          </div>
        ) : resumes.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume) => (
              <div key={resume.id} className="glass rounded-[1.5rem] border border-border/60 p-5 shadow-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-foreground">{resume.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{resume.file_name}</p>
                  </div>
                  <span className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                    {resume.ats_score ?? "—"}
                  </span>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{resume.analysis_status === "completed" ? "Analysis ready" : resume.analysis_status}</p>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

function MetricCard({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/40 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-3 font-heading text-3xl font-semibold text-foreground">{value}</p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{help}</p>
    </div>
  );
}

function Panel({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-[1.75rem] border border-border/60 p-6 shadow-card">
      <div className="mb-4">
        <h3 className="font-heading text-xl font-semibold text-foreground">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function List({ items, fallback, tone = "default" }: { items: string[]; fallback: string; tone?: "default" | "success" | "warning" }) {
  if (!items.length) return <MutedText text={fallback} />;

  const toneClass = tone === "success" ? "bg-success/10 text-foreground" : tone === "warning" ? "bg-warning/10 text-foreground" : "bg-card/40 text-foreground";

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className={cn("rounded-2xl border border-border/60 px-4 py-3 text-sm leading-6", toneClass)}>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-sm text-foreground shadow-card">{children}</span>;
}

function MutedText({ text }: { text: string }) {
  return <p className="rounded-2xl border border-border/60 bg-card/40 px-4 py-4 text-sm leading-6 text-muted-foreground">{text}</p>;
}

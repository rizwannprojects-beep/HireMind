import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, GraduationCap, Hammer, Loader2, Target, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { listResumes } from "@/services/resumes";
import { analyzeSkillGap, deleteSkillGap, listSkillGaps, type LearningSuggestion } from "@/services/skillGap";
import { ScoreRing } from "@/components/dashboard/ScoreRing";
import { EmptyState } from "@/components/dashboard/EmptyState";

const typeIcons: Record<LearningSuggestion["type"], typeof BookOpen> = {
  course: GraduationCap,
  book: BookOpen,
  project: Hammer,
  certification: Target,
};

export function SkillGapAnalyzer() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [targetRole, setTargetRole] = useState(profile?.target_role ?? "");

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: !!user });
  const { data: gaps = [], isLoading } = useQuery({ queryKey: ["skill-gaps"], queryFn: () => listSkillGaps(), enabled: !!user });

  const latestResume = useMemo(() => resumes.find((r) => r.parsed_text) ?? null, [resumes]);
  const latest = gaps[0];

  const analyze = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in required");
      if (!targetRole.trim()) throw new Error("Target role required.");
      if (!latestResume?.parsed_text) throw new Error("Upload a resume first to analyze skills.");
      return analyzeSkillGap({ userId: user.id, targetRole: targetRole.trim(), resumeText: latestResume.parsed_text });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["skill-gaps"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      toast.success("Analysis ready");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Analysis failed"),
  });

  const remove = useMutation({
    mutationFn: deleteSkillGap,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["skill-gaps"] }); toast.success("Deleted"); },
  });

  const suggestions: LearningSuggestion[] = Array.isArray(latest?.learning_suggestions)
    ? (latest!.learning_suggestions as unknown as LearningSuggestion[])
    : [];

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="glass overflow-hidden rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8"
      >
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Target className="h-3.5 w-3.5" /> Skill gap analyzer
            </div>
            <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">Know exactly what to learn next</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              Compare your resume against your target role. Get a readiness score, missing skills, and a curated learning plan.
            </p>
            <div className="grid gap-3 sm:grid-cols-[2fr_auto]">
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Target role</Label>
                <Input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Senior Product Engineer" />
              </div>
              <div className="flex items-end">
                <Button className="gradient-bg w-full rounded-xl text-primary-foreground shadow-elevated sm:w-auto" onClick={() => analyze.mutate()} disabled={analyze.isPending}>
                  {analyze.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
                  Analyze
                </Button>
              </div>
            </div>
          </div>

          <div className="glass flex items-center justify-center rounded-[1.75rem] border border-border/60 p-6 shadow-card">
            {latest ? (
              <div className="text-center">
                <ScoreRing score={latest.readiness_score ?? 0} size={170} strokeWidth={12} />
                <p className="mt-4 text-xs uppercase tracking-[0.22em] text-primary">Readiness for</p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground">{latest.target_role}</p>
              </div>
            ) : (
              <EmptyState icon={Target} title="No analysis yet" description="Run your first scan to see readiness, gaps, and a learning roadmap." />
            )}
          </div>
        </div>
      </motion.section>

      {latest ? (
        <section className="grid gap-6 lg:grid-cols-2">
          <Panel title="Strengths" desc="What's already aligned with this role.">
            <Tags items={latest.strengths} tone="success" empty="No strengths detected." />
          </Panel>
          <Panel title="Skills you have" desc="Demonstrated in your resume.">
            <Tags items={latest.current_skills} empty="None detected." />
          </Panel>
          <Panel title="Missing skills" desc="Add these to close the gap.">
            <Tags items={latest.missing_skills} tone="warning" empty="No critical gaps." />
          </Panel>
          <Panel title="Learning plan" desc="Curated next steps.">
            {suggestions.length === 0 ? (
              <p className="rounded-2xl border border-border/60 bg-card/40 p-4 text-sm text-muted-foreground">No suggestions yet.</p>
            ) : (
              <ul className="space-y-3">
                {suggestions.map((s, i) => {
                  const Icon = typeIcons[s.type] ?? BookOpen;
                  return (
                    <motion.li
                      key={`${s.skill}-${i}`}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex gap-3 rounded-2xl border border-border/60 bg-card/40 p-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{s.skill}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{s.resource}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.15em] text-primary">{s.type} · {s.duration}</p>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </section>
      ) : null}

      {gaps.length > 1 ? (
        <section className="space-y-3">
          <h3 className="font-heading text-xl font-semibold text-foreground">Past analyses</h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {gaps.slice(1).map((g) => (
                <motion.div key={g.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass flex items-center justify-between gap-3 rounded-2xl border border-border/60 p-4 shadow-card">
                  <div>
                    <p className="font-medium text-foreground">{g.target_role}</p>
                    <p className="text-xs text-muted-foreground">Score {g.readiness_score ?? 0}/100</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => remove.mutate(g.id)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      ) : null}

      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
    </div>
  );
}

function Panel({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[1.75rem] border border-border/60 p-6 shadow-card">
      <h3 className="font-heading text-xl font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      <div className="mt-4">{children}</div>
    </motion.section>
  );
}

function Tags({ items, tone = "default", empty }: { items: string[]; tone?: "default" | "success" | "warning"; empty: string }) {
  if (!items.length) return <p className="rounded-2xl border border-border/60 bg-card/40 p-4 text-sm text-muted-foreground">{empty}</p>;
  const cls = tone === "success" ? "border-success/40 bg-success/10" : tone === "warning" ? "border-warning/40 bg-warning/10" : "border-border/60 bg-card/60";
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className={`rounded-full border px-3 py-1.5 text-sm text-foreground shadow-card ${cls}`}>{t}</span>
      ))}
    </div>
  );
}

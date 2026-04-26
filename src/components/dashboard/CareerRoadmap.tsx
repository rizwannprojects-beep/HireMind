import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Briefcase, Compass, GraduationCap, Hammer, Loader2, Map, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { listResumes } from "@/services/resumes";
import { deleteRoadmap, generateRoadmap, listRoadmaps, type Milestone } from "@/services/roadmaps";
import { EmptyState } from "@/components/dashboard/EmptyState";

const categoryStyle: Record<Milestone["category"], { icon: typeof BookOpen; color: string }> = {
  learning: { icon: GraduationCap, color: "bg-primary/15 text-primary border-primary/40" },
  project: { icon: Hammer, color: "bg-accent/15 text-accent-foreground border-accent/40" },
  networking: { icon: Users, color: "bg-success/15 text-success border-success/40" },
  "job-search": { icon: Briefcase, color: "bg-warning/15 text-foreground border-warning/40" },
  certification: { icon: BookOpen, color: "bg-secondary text-foreground border-border/60" },
};

export function CareerRoadmap() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [goal, setGoal] = useState("");
  const [horizon, setHorizon] = useState("12");

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: !!user });
  const { data: roadmaps = [] } = useQuery({ queryKey: ["roadmaps"], queryFn: () => listRoadmaps(), enabled: !!user });
  const latest = roadmaps[0];
  const milestones: Milestone[] = useMemo(
    () => (Array.isArray(latest?.milestones) ? (latest!.milestones as unknown as Milestone[]) : []),
    [latest],
  );

  const generate = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in");
      if (!goal.trim()) throw new Error("Goal is required.");
      const resumeText = resumes.find((r) => r.parsed_text)?.parsed_text ?? "";
      return generateRoadmap({
        userId: user.id,
        goal: goal.trim(),
        horizonMonths: parseInt(horizon, 10),
        currentRole: profile?.target_role ?? profile?.headline ?? "",
        resumeText,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roadmaps"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      toast.success("Roadmap built");
      setGoal("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const remove = useMutation({
    mutationFn: deleteRoadmap,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["roadmaps"] }); toast.success("Removed"); },
  });

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="glass rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8"
      >
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Compass className="h-3.5 w-3.5" /> Career roadmap generator
            </div>
            <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">Your personalized path forward</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              Tell us where you want to be. We'll generate a month-by-month plan with concrete milestones, deliverables, and skills to learn.
            </p>
          </div>

          <div className="glass space-y-4 rounded-[1.75rem] border border-border/60 p-5 shadow-card">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Career goal</Label>
              <Input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Become a Staff Frontend Engineer at a Series B startup" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Horizon</Label>
              <Select value={horizon} onValueChange={setHorizon}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">6 months</SelectItem>
                  <SelectItem value="12">12 months</SelectItem>
                  <SelectItem value="18">18 months</SelectItem>
                  <SelectItem value="24">24 months</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="gradient-bg w-full rounded-xl text-primary-foreground shadow-elevated" onClick={() => generate.mutate()} disabled={generate.isPending}>
              {generate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Map className="h-4 w-4" />}
              Generate roadmap
            </Button>
          </div>
        </div>
      </motion.section>

      {latest ? (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[2rem] border border-border/60 p-6 shadow-card md:p-8">
          <header className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Active roadmap</p>
              <h3 className="mt-2 font-heading text-2xl font-semibold text-foreground">{latest.goal}</h3>
              {latest.summary ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{latest.summary}</p> : null}
            </div>
            <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => remove.mutate(latest.id)}>
              <Trash2 className="h-4 w-4" /> Remove
            </Button>
          </header>

          <div className="relative">
            <div className="absolute left-5 top-2 bottom-2 w-px bg-gradient-to-b from-primary/40 via-border/60 to-transparent md:left-7" aria-hidden />
            <ol className="space-y-4">
              {milestones.map((m, i) => {
                const meta = categoryStyle[m.category] ?? categoryStyle.learning;
                const Icon = meta.icon;
                return (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                    className="relative pl-12 md:pl-16"
                  >
                    <div className={`absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-2xl border shadow-card md:h-14 md:w-14 ${meta.color}`}>
                      <Icon className="h-4 w-4 md:h-5 md:w-5" />
                    </div>
                    <div className="glass rounded-[1.5rem] border border-border/60 p-5 shadow-card">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-primary">Month {m.month}</span>
                        <span className="rounded-full border border-border/60 bg-card/40 px-3 py-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">{m.category}</span>
                      </div>
                      <h4 className="mt-3 font-heading text-lg font-semibold text-foreground">{m.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{m.description}</p>
                      {m.skills?.length ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {m.skills.map((s) => (
                            <span key={s} className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs text-primary">{s}</span>
                          ))}
                        </div>
                      ) : null}
                      {m.deliverables?.length ? (
                        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                          {m.deliverables.map((d) => <li key={d}>✓ {d}</li>)}
                        </ul>
                      ) : null}
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </motion.section>
      ) : (
        <EmptyState icon={Compass} title="No roadmap yet" description="Set a goal above to generate your first plan." />
      )}

      {roadmaps.length > 1 ? (
        <section className="space-y-3">
          <h3 className="font-heading text-xl font-semibold text-foreground">Past roadmaps</h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {roadmaps.slice(1).map((r) => (
                <motion.div key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass flex items-center justify-between gap-3 rounded-2xl border border-border/60 p-4 shadow-card">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{r.goal}</p>
                    <p className="text-xs text-muted-foreground">{r.horizon_months} months</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => remove.mutate(r.id)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      ) : null}
    </div>
  );
}

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BookmarkPlus, Briefcase, ExternalLink, Filter, Loader2, MapPin, Search, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { listResumes } from "@/services/resumes";
import { listJobListings, listSavedJobs, saveJob, scoreJobMatch, unsaveJob, type JobListing } from "@/services/jobMatch";
import { EmptyState } from "@/components/dashboard/EmptyState";

export function JobMatcher() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [experience, setExperience] = useState<"all" | "junior" | "mid" | "senior">("all");

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: !!user });
  const { data: listings = [], isLoading } = useQuery({
    queryKey: ["job-listings", { remoteOnly, experience, search }],
    queryFn: () => listJobListings({
      remote: remoteOnly || undefined,
      experienceLevel: experience === "all" ? undefined : experience,
      search: search || undefined,
    }),
  });
  const { data: saved = [] } = useQuery({ queryKey: ["saved-jobs"], queryFn: listSavedJobs, enabled: !!user });

  const resumeText = resumes.find((r) => r.parsed_text)?.parsed_text ?? "";
  const savedIds = useMemo(() => new Set(saved.map((s) => s.job_listing_id)), [saved]);

  const scored = useMemo(() => {
    return listings
      .map((j) => {
        const { score, reasons } = scoreJobMatch(j, resumeText);
        return { ...j, matchScore: score, matchReasons: reasons };
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [listings, resumeText]);

  const save = useMutation({
    mutationFn: async (j: JobListing & { matchScore: number; matchReasons: string[] }) => {
      if (!user) throw new Error("Sign in");
      return saveJob({ userId: user.id, jobListingId: j.id, matchScore: j.matchScore, matchReasons: j.matchReasons });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["saved-jobs"] }); toast.success("Saved"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const unsave = useMutation({
    mutationFn: unsaveJob,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["saved-jobs"] }); toast.success("Removed"); },
  });

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="glass rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Briefcase className="h-3.5 w-3.5" /> Smart job matcher
            </div>
            <h2 className="mt-3 font-heading text-3xl font-semibold text-foreground md:text-4xl">Roles that actually fit you</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
              Curated openings from top product companies, scored against your resume signals.
            </p>
          </div>
          {!resumeText ? (
            <span className="rounded-2xl border border-warning/40 bg-warning/10 px-4 py-2 text-xs text-foreground">
              Upload a resume for smarter scoring.
            </span>
          ) : null}
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-[2fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-10" placeholder="Search role, company, location" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Level</Label>
            <Select value={experience} onValueChange={(v) => setExperience(v as typeof experience)}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All levels</SelectItem>
                <SelectItem value="junior">Junior</SelectItem>
                <SelectItem value="mid">Mid</SelectItem>
                <SelectItem value="senior">Senior</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant={remoteOnly ? "default" : "outline"} className="rounded-xl" onClick={() => setRemoteOnly((v) => !v)}>
            <Filter className="h-4 w-4" /> Remote only
          </Button>
        </div>
      </motion.section>

      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass h-44 animate-pulse rounded-[1.5rem] border border-border/60" />
          ))}
        </div>
      ) : scored.length === 0 ? (
        <EmptyState icon={Sparkles} title="No matches with these filters" description="Try clearing filters or broadening your search." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence>
            {scored.map((job, i) => {
              const savedRow = saved.find((s) => s.job_listing_id === job.id);
              return (
                <motion.article
                  key={job.id}
                  layout
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="glass flex flex-col gap-4 rounded-[1.5rem] border border-border/60 p-5 shadow-card"
                >
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.2em] text-primary">{job.company_name}</p>
                      <h4 className="mt-1 font-heading text-lg font-semibold text-foreground">{job.role}</h4>
                      <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {job.location}{job.remote ? " · Remote" : ""}
                      </p>
                    </div>
                    <ScoreBadge score={job.matchScore} />
                  </header>
                  <p className="text-sm leading-6 text-muted-foreground line-clamp-2">{job.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.required_skills.slice(0, 5).map((s) => (
                      <span key={s} className="rounded-full border border-border/60 bg-card/60 px-2.5 py-1 text-xs text-foreground">{s}</span>
                    ))}
                  </div>
                  {job.matchReasons.length ? (
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {job.matchReasons.map((r) => <li key={r}>· {r}</li>)}
                    </ul>
                  ) : null}
                  <div className="mt-auto flex items-center gap-2">
                    {savedIds.has(job.id) ? (
                      <Button variant="outline" className="rounded-xl" onClick={() => savedRow && unsave.mutate(savedRow.id)}>
                        <Trash2 className="h-4 w-4" /> Saved
                      </Button>
                    ) : (
                      <Button variant="outline" className="rounded-xl" onClick={() => save.mutate(job)} disabled={save.isPending}>
                        {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkPlus className="h-4 w-4" />} Save
                      </Button>
                    )}
                    {job.apply_url ? (
                      <Button asChild className="ml-auto gradient-bg rounded-xl text-primary-foreground">
                        <a href={job.apply_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Apply</a>
                      </Button>
                    ) : null}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 75 ? "bg-success/15 text-success border-success/40"
    : score >= 50 ? "bg-primary/15 text-primary border-primary/40"
    : "bg-warning/15 text-foreground border-warning/40";
  return (
    <div className={`shrink-0 rounded-2xl border px-3 py-2 text-center ${tone}`}>
      <p className="font-heading text-xl font-bold leading-none">{score}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em]">match</p>
    </div>
  );
}

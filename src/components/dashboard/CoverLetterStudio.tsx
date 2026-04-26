import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Loader2, Mail, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { listResumes } from "@/services/resumes";
import { deleteCoverLetter, generateCoverLetter, listCoverLetters } from "@/services/coverLetters";
import { EmptyState } from "@/components/dashboard/EmptyState";

export function CoverLetterStudio() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [jobTitle, setJobTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [tone, setTone] = useState<"professional" | "enthusiastic" | "concise" | "friendly">("professional");

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: !!user });
  const { data: letters = [], isLoading } = useQuery({
    queryKey: ["cover-letters"], queryFn: () => listCoverLetters(), enabled: !!user,
  });

  const latestResume = useMemo(() => resumes.find((r) => r.parsed_text) ?? null, [resumes]);

  const generate = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in required");
      if (!jobTitle.trim() || !companyName.trim()) throw new Error("Job title and company are required.");
      return generateCoverLetter({
        userId: user.id,
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobDescription: jobDescription.trim(),
        tone,
        resumeText: latestResume?.parsed_text ?? "",
        applicantName: profile?.full_name ?? user.email?.split("@")[0] ?? "",
        resumeId: latestResume?.id ?? null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cover-letters"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      toast.success("Cover letter ready");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Generation failed"),
  });

  const remove = useMutation({
    mutationFn: deleteCoverLetter,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cover-letters"] }); toast.success("Deleted"); },
  });

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="glass overflow-hidden rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8"
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Mail className="h-3.5 w-3.5" /> Cover letter studio
            </div>
            <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">Tailored cover letters in seconds</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              We blend your resume signals with the role's language and ship a recruiter-grade draft you can edit instantly.
            </p>
            {!latestResume ? (
              <p className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
                Tip: upload a resume first for sharper, personalized drafts.
              </p>
            ) : null}
          </div>

          <div className="glass space-y-4 rounded-[1.75rem] border border-border/60 p-5 shadow-card">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Job title">
                <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Senior Frontend Engineer" />
              </Field>
              <Field label="Company">
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Linear" />
              </Field>
            </div>
            <Field label="Tone">
              <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="enthusiastic">Enthusiastic</SelectItem>
                  <SelectItem value="concise">Concise</SelectItem>
                  <SelectItem value="friendly">Friendly</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Job description (optional)">
              <Textarea
                value={jobDescription} onChange={(e) => setJobDescription(e.target.value)}
                rows={4} placeholder="Paste the JD for sharper alignment…" className="resize-none"
              />
            </Field>
            <Button
              className="gradient-bg w-full rounded-xl text-primary-foreground shadow-elevated"
              onClick={() => generate.mutate()} disabled={generate.isPending}
            >
              {generate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              Generate cover letter
            </Button>
          </div>
        </div>
      </motion.section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-2xl font-semibold text-foreground">Your library</h3>
            <p className="text-sm text-muted-foreground">Every draft is saved automatically.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="glass h-48 animate-pulse rounded-[1.5rem] border border-border/60" />
            ))}
          </div>
        ) : letters.length === 0 ? (
          <EmptyState icon={Sparkles} title="No cover letters yet" description="Generate your first tailored draft above." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {letters.map((letter) => (
                <motion.article
                  key={letter.id}
                  layout
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="glass flex flex-col gap-3 rounded-[1.5rem] border border-border/60 p-5 shadow-card"
                >
                  <header className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-primary">{letter.tone}</p>
                      <h4 className="mt-1 font-heading text-lg font-semibold text-foreground">{letter.job_title}</h4>
                      <p className="text-sm text-muted-foreground">{letter.company_name}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => { navigator.clipboard.writeText(letter.body); toast.success("Copied"); }}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-destructive" onClick={() => remove.mutate(letter.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </header>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-2xl border border-border/60 bg-card/40 p-4 font-sans text-sm leading-6 text-foreground">
                    {letter.body}
                  </pre>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Copy, Download, ExternalLink, Globe, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { listResumes } from "@/services/resumes";
import { generatePortfolio, getMyPortfolio } from "@/services/portfolio";
import { renderPortfolioHTML } from "@/lib/portfolioTemplate";
import { EmptyState } from "@/components/dashboard/EmptyState";

export function PortfolioStudio() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [generating, setGenerating] = useState(false);

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: !!user });
  const { data: portfolio } = useQuery({
    queryKey: ["my-portfolio", user?.id],
    queryFn: () => (user ? getMyPortfolio(user.id) : null),
    enabled: !!user,
  });

  const latestResumeText = useMemo(() => resumes.find((r) => r.parsed_text)?.parsed_text ?? "", [resumes]);

  const generate = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in");
      if (!latestResumeText) throw new Error("Upload a resume first.");
      setGenerating(true);
      return generatePortfolio({
        userId: user.id,
        fullName: profile?.full_name || user.email?.split("@")[0] || "Your Name",
        resumeText: latestResumeText,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-portfolio"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      toast.success("Portfolio published");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
    onSettled: () => setGenerating(false),
  });

  const publicUrl = portfolio ? `${window.location.origin}/p/${portfolio.slug}` : "";

  const downloadZip = async () => {
    if (!portfolio) return;
    const zip = new JSZip();
    zip.file("index.html", renderPortfolioHTML(portfolio));
    zip.file("README.md", `# ${portfolio.full_name}'s Portfolio\n\nOpen \`index.html\` in any browser, or deploy to Vercel/Netlify/GitHub Pages.\n`);
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${portfolio.slug}-portfolio.zip`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded ZIP");
  };

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="glass overflow-hidden rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8"
      >
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card">
              <Globe className="h-3.5 w-3.5" /> Portfolio generator
            </div>
            <h2 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">A polished site, generated from your resume</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              We pull skills, projects, and experience from your latest resume and ship a public, shareable portfolio you can hand to recruiters in one click.
            </p>
            <Button className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" onClick={() => generate.mutate()} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {portfolio ? "Regenerate from latest resume" : "Generate portfolio"}
            </Button>
            {!latestResumeText ? (
              <p className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
                Upload a resume first — we use its text to build your sections.
              </p>
            ) : null}
          </div>

          <div className="glass space-y-4 rounded-[1.75rem] border border-border/60 p-5 shadow-card">
            {portfolio ? (
              <>
                <p className="text-xs uppercase tracking-[0.22em] text-primary">Your live URL</p>
                <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card/40 p-3">
                  <code className="flex-1 truncate text-sm">{publicUrl}</code>
                  <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(publicUrl); toast.success("Link copied"); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button asChild variant="outline" className="rounded-xl">
                    <a href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Open</a>
                  </Button>
                  <Button onClick={downloadZip} variant="outline" className="rounded-xl">
                    <Download className="h-4 w-4" /> Download ZIP
                  </Button>
                </div>
              </>
            ) : (
              <EmptyState icon={Sparkles} title="No portfolio yet" description="Generate your first portfolio with one click." />
            )}
          </div>
        </div>
      </motion.section>

      {portfolio ? (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[2rem] border border-border/60 p-6 shadow-card md:p-8">
          <header className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Live preview</p>
              <h3 className="mt-2 font-heading text-2xl font-semibold text-foreground">{portfolio.full_name}</h3>
              {portfolio.headline ? <p className="text-sm text-muted-foreground">{portfolio.headline}</p> : null}
            </div>
          </header>
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/40">
            <iframe
              title="Portfolio preview"
              srcDoc={renderPortfolioHTML(portfolio)}
              className="h-[600px] w-full"
            />
          </div>
        </motion.section>
      ) : null}
    </div>
  );
}

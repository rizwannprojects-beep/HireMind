import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import {
  Briefcase,
  Compass,
  FileText,
  Globe,
  Mail,
  Menu,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
  UserCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccentPicker } from "@/components/AccentPicker";
import { useAuth } from "@/hooks/use-auth";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { AppSidebar, MobileBottomNav, type NavItem } from "@/components/dashboard/AppSidebar";
import { StatCard } from "@/components/dashboard/StatCard";
import { NotificationsBell, buildSmartNotifications } from "@/components/dashboard/Notifications";
import { listActivityEvents } from "@/services/activity";
import { listInterviews } from "@/services/interviews";
import { listJobs } from "@/services/jobs";
import { listResumes } from "@/services/resumes";

// Lazy-load heavy dashboard tools to keep initial bundle small
const ResumeAnalyzer = lazy(() => import("@/components/dashboard/ResumeAnalyzer").then((m) => ({ default: m.ResumeAnalyzer })));
const MockInterview = lazy(() => import("@/components/dashboard/MockInterview").then((m) => ({ default: m.MockInterview })));
const JobTracker = lazy(() => import("@/components/dashboard/JobTracker").then((m) => ({ default: m.JobTracker })));
const JobMatcher = lazy(() => import("@/components/dashboard/JobMatcher").then((m) => ({ default: m.JobMatcher })));
const CoverLetterStudio = lazy(() => import("@/components/dashboard/CoverLetterStudio").then((m) => ({ default: m.CoverLetterStudio })));
const SkillGapAnalyzer = lazy(() => import("@/components/dashboard/SkillGapAnalyzer").then((m) => ({ default: m.SkillGapAnalyzer })));
const CareerRoadmap = lazy(() => import("@/components/dashboard/CareerRoadmap").then((m) => ({ default: m.CareerRoadmap })));
const PortfolioStudio = lazy(() => import("@/components/dashboard/PortfolioStudio").then((m) => ({ default: m.PortfolioStudio })));
const ProfilePanel = lazy(() => import("@/components/dashboard/ProfilePanel").then((m) => ({ default: m.ProfilePanel })));

const SectionSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-32 w-full rounded-xl" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

const navItems: readonly NavItem[] = [
  { id: "resume", label: "Resume Analyzer", icon: FileText },
  { id: "interview", label: "Mock Interview", icon: MessageSquare },
  { id: "matcher", label: "Job Matcher", icon: Sparkles },
  { id: "tracker", label: "Job Tracker", icon: Briefcase },
  { id: "cover", label: "Cover Letters", icon: Mail },
  { id: "skills", label: "Skill Gap", icon: Target },
  { id: "roadmap", label: "Career Roadmap", icon: Compass },
  { id: "portfolio", label: "Portfolio", icon: Globe },
  { id: "profile", label: "Profile", icon: UserCircle2 },
] as const;

type Section = (typeof navItems)[number]["id"];
const VALID_SECTIONS = navItems.map((i) => i.id) as readonly Section[];
const DEFAULT_SECTION: Section = "resume";

function isValidSection(value: string | undefined): value is Section {
  return !!value && (VALID_SECTIONS as readonly string[]).includes(value);
}

function greetingFor(name: string) {
  const hour = new Date().getHours();
  const part = hour < 5 ? "Working late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${name}`;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const params = useParams<{ section?: string }>();
  const section: Section = isValidSection(params.section) ? params.section : DEFAULT_SECTION;

  // Normalize URL: redirect /dashboard or /dashboard/<invalid> to /dashboard/<default>
  useEffect(() => {
    if (!params.section || !isValidSection(params.section)) {
      navigate(`/dashboard/${DEFAULT_SECTION}`, { replace: true });
    }
  }, [params.section, navigate]);

  const setSection = useCallback(
    (id: Section) => {
      navigate(`/dashboard/${id}`);
    },
    [navigate],
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { user, profile, signOut } = useAuth();

  const { data: resumes = [] } = useQuery({ queryKey: ["resumes"], queryFn: () => listResumes(), enabled: Boolean(user) });
  const { data: interviews = [] } = useQuery({ queryKey: ["interviews"], queryFn: () => listInterviews(), enabled: Boolean(user) });
  const { data: jobs = [] } = useQuery({ queryKey: ["jobs"], queryFn: () => listJobs(), enabled: Boolean(user) });
  const { data: activity = [] } = useQuery({ queryKey: ["activity"], queryFn: () => listActivityEvents(), enabled: Boolean(user) });

  const latestResumeScore = resumes[0]?.ats_score ?? 0;
  const completedInterviews = interviews.filter((item) => item.status === "completed");
  const pendingApplications = jobs.filter((j) => ["applied", "interview"].includes((j.status ?? "").toLowerCase())).length;

  const displayName = profile?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const headline = profile?.headline || "Your AI-powered career operating system.";

  const stats = useMemo(
    () => [
      {
        label: "Resume score",
        value: latestResumeScore || "—",
        icon: TrendingUp,
        description: latestResumeScore ? "Most recent ATS score" : "Upload a resume to score it",
      },
      {
        label: "Interviews done",
        value: completedInterviews.length,
        icon: MessageSquare,
        description: completedInterviews.length ? "Completed sessions with feedback" : "Start your first interview",
      },
      {
        label: "Jobs tracked",
        value: jobs.length,
        icon: Briefcase,
        description: jobs.length ? "Roles across your pipeline" : "Add an opportunity",
      },
      {
        label: "In progress",
        value: pendingApplications,
        icon: Target,
        description: pendingApplications ? "Applications awaiting next step" : "No pending applications",
      },
    ],
    [completedInterviews.length, jobs.length, latestResumeScore, pendingApplications],
  );

  const notifications = useMemo(
    () =>
      buildSmartNotifications({
        resumeScore: latestResumeScore,
        jobsCount: jobs.length,
        pendingApplications,
        hasInterview: completedInterviews.length > 0,
      }),
    [completedInterviews.length, jobs.length, latestResumeScore, pendingApplications],
  );

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success("Signed out");
      navigate("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    }
  };

  const renderSection = () => {
    switch (section) {
      case "resume": return <ResumeAnalyzer />;
      case "interview": return <MockInterview />;
      case "matcher": return <JobMatcher />;
      case "tracker": return <JobTracker />;
      case "cover": return <CoverLetterStudio />;
      case "skills": return <SkillGapAnalyzer />;
      case "roadmap": return <CareerRoadmap />;
      case "portfolio": return <PortfolioStudio />;
      case "profile": return <ProfilePanel />;
      default: return null;
    }
  };

  const activeLabel = navItems.find((i) => i.id === section)?.label ?? "";

  return (
    <div className="relative min-h-screen bg-background">
      <div className="flex min-h-screen">
        <AppSidebar
          items={navItems}
          activeId={section}
          onSelect={(id) => setSection(id as Section)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          mobileOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          userName={profile?.full_name || user?.email?.split("@")[0] || "Career builder"}
          userHeadline={headline}
          onSignOut={handleSignOut}
          onQuickAction={() => setSection("profile")}
        />

        <div className="flex min-h-screen flex-1 flex-col pb-20 md:pb-0">
          {/* Top bar */}
          <header className="sticky top-0 z-30 h-14 border-b border-border/60 bg-background/80 backdrop-blur-xl">
            <div className="mx-auto flex h-full max-w-[1200px] items-center gap-3 px-6">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
              <h1 className="truncate text-sm font-semibold text-foreground">{activeLabel}</h1>
              <div className="ml-auto flex items-center gap-1">
                <NotificationsBell notifications={notifications} />
                <AccentPicker compact />
                <ThemeToggle />
              </div>
            </div>
          </header>

          <main className="flex-1">
            <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-8">
              {/* Hero greeting — minimal */}
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl border border-border/60 bg-card p-8 md:p-10"
              >
                <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                  <div className="max-w-xl">
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      AI Career OS
                    </p>
                    <h2 className="mt-3 font-heading text-2xl font-semibold leading-tight text-foreground md:text-3xl">
                      {greetingFor(displayName)}
                    </h2>
                    <p className="mt-3 text-[15px] leading-7 text-muted-foreground">
                      Turn your resume into job offers. Practice interviews, track applications, and get smart AI feedback — all in one workspace.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      <Button onClick={() => setSection("resume")} className="gap-2">
                        <FileText className="h-4 w-4" /> Analyze resume
                      </Button>
                      <Button variant="outline" onClick={() => setSection("interview")} className="gap-2">
                        <MessageSquare className="h-4 w-4" /> Mock interview
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* Stats */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat, i) => (
                  <StatCard key={stat.label} {...stat} index={i} />
                ))}
              </section>

              {/* Active section + side rail */}
              <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                <motion.div
                  key={section}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  <Suspense fallback={<SectionSkeleton />}>{renderSection()}</Suspense>
                </motion.div>

                <aside className="space-y-6">
                  {/* Today's focus — moved here as a calmer secondary card */}
                  <section className="rounded-xl border border-border/60 bg-card p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Today's focus</p>
                      <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">On track</span>
                    </div>
                    <h3 className="mt-3 text-[15px] font-semibold text-foreground">Ship one application</h3>
                    <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
                      Pick a role from Job Matcher, generate a tailored cover letter, and submit it before noon.
                    </p>
                  </section>

                  <section className="rounded-xl border border-border/60 bg-card p-5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Recent activity</p>
                    {activity.length ? (
                      <div className="relative mt-4 space-y-3">
                        <span className="absolute left-[7px] top-2 bottom-2 w-px bg-border" aria-hidden />
                        {activity.slice(0, 6).map((event, i) => (
                          <motion.div
                            key={event.id}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, delay: i * 0.03 }}
                            className="relative pl-6"
                          >
                            <span className="absolute left-1 top-1.5 h-2 w-2 rounded-full bg-primary ring-4 ring-card" />
                            <p className="text-[13px] font-medium text-foreground">{event.title}</p>
                            {event.description ? (
                              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{event.description}</p>
                            ) : null}
                            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                              {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                            </p>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4">
                        <EmptyState icon={Sparkles} title="No recent activity" description="Your uploads, interviews, and job changes will appear here." />
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-border/60 bg-card p-5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Quick actions</p>
                    <div className="mt-4 grid gap-2">
                      <QuickAction icon={FileText} title="Analyze resume" description="Upload a fresh PDF and get ATS feedback." onClick={() => setSection("resume")} />
                      <QuickAction icon={MessageSquare} title="Practice interview" description="Launch a role-specific question flow." onClick={() => setSection("interview")} />
                      <QuickAction icon={Briefcase} title="Update pipeline" description="Add or move your latest application." onClick={() => setSection("tracker")} />
                      <QuickAction icon={Mail} title="Draft cover letter" description="Generate a tailored draft in seconds." onClick={() => setSection("cover")} />
                    </div>
                  </section>
                </aside>
              </section>
            </div>
          </main>
        </div>
      </div>

      <MobileBottomNav items={navItems} activeId={section} onSelect={(id) => setSection(id as Section)} />
    </div>
  );
};

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex items-start gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-accent/40 focus-ring"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <Icon className="h-4 w-4 text-primary" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
    </button>
  );
}

export default Dashboard;

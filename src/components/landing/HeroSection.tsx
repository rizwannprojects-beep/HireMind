import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, FileText, CheckCircle, AlertTriangle, XCircle, Briefcase } from "lucide-react";
import { motion } from "framer-motion";

const jobEntries = [
  { company: "Google", role: "Frontend Engineer", status: "Applied", color: "bg-primary/10 text-primary" },
  { company: "Amazon", role: "SDE II", status: "Interview", color: "bg-success/10 text-success" },
  { company: "TCS", role: "Software Dev", status: "Rejected", color: "bg-destructive/10 text-destructive" },
];

export function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 overflow-hidden">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="container relative max-w-6xl mx-auto">
        {/* Hero Text */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl mx-auto text-center"
        >
          <h1 className="font-heading text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
            Get hired faster with{" "}
            <span className="gradient-text">AI-powered career tools</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Analyze your resume, practice interviews, and track job applications — all in one platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/auth?mode=signup">
              <Button size="lg" className="gradient-bg text-primary-foreground px-8 h-12 text-base w-full sm:w-auto">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg" className="h-12 text-base w-full sm:w-auto">
                <Play className="mr-2 h-4 w-4" />
                See Demo
              </Button>
            </a>
          </div>
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-16 max-w-5xl mx-auto"
        >
          <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-xl shadow-elevated p-4 md:p-6">
            <div className="grid md:grid-cols-3 gap-4">
              {/* Resume Analysis Card */}
              <div className="md:col-span-2 rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="h-5 w-5 text-primary" />
                  <h3 className="font-heading font-semibold">Resume Analysis</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Your resume is missing key skills like <span className="font-medium text-foreground">React</span> and <span className="font-medium text-foreground">Node.js</span>
                </p>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-success shrink-0" />
                    <span>Strong action verbs used throughout</span>
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    <span>Add more quantified achievements</span>
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <XCircle className="h-4 w-4 text-destructive shrink-0" />
                    <span>Missing skills section for ATS</span>
                  </li>
                </ul>
              </div>

              {/* ATS Score Card */}
              <div className="rounded-xl border bg-card p-5 shadow-card flex flex-col items-center justify-center text-center">
                <p className="text-sm text-muted-foreground mb-2">ATS Score</p>
                <div className="text-6xl font-heading font-bold gradient-text leading-none">87<span className="text-3xl">%</span></div>
                <p className="text-xs text-muted-foreground mt-2">Above average</p>
                <div className="w-full mt-4 h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full w-[87%] rounded-full gradient-bg" />
                </div>
              </div>

              {/* Job Tracker Mini */}
              <div className="md:col-span-3 rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-center gap-2 mb-4">
                  <Briefcase className="h-5 w-5 text-primary" />
                  <h3 className="font-heading font-semibold">Job Tracker</h3>
                </div>
                <div className="space-y-2">
                  {jobEntries.map((job) => (
                    <div key={job.company} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-2.5">
                      <div>
                        <p className="text-sm font-medium">{job.role}</p>
                        <p className="text-xs text-muted-foreground">{job.company}</p>
                      </div>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${job.color}`}>
                        {job.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

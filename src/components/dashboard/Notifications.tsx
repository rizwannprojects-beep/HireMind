import { Bell, FileText, Sparkles, Target } from "lucide-react";
import { useMemo } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface SmartNotification {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "info" | "warn" | "success";
}

export function buildSmartNotifications(input: {
  resumeScore: number;
  jobsCount: number;
  pendingApplications: number;
  hasInterview: boolean;
}): SmartNotification[] {
  const out: SmartNotification[] = [];
  if (input.resumeScore < 70) {
    out.push({
      id: "score",
      title: "Improve your resume score",
      description: `Your latest ATS score is ${input.resumeScore || "—"}. Open Resume Analyzer for AI suggestions.`,
      icon: Target,
      tone: "warn",
    });
  }
  if (input.pendingApplications > 0) {
    out.push({
      id: "pending",
      title: `You have ${input.pendingApplications} pending applications`,
      description: "Move them through your pipeline to keep momentum.",
      icon: FileText,
      tone: "info",
    });
  }
  if (!input.hasInterview) {
    out.push({
      id: "practice",
      title: "Practice a mock interview",
      description: "Run a 10-minute role-specific session to sharpen answers.",
      icon: Sparkles,
      tone: "info",
    });
  }
  return out;
}

export function NotificationsBell({ notifications }: { notifications: SmartNotification[] }) {
  const count = notifications.length;
  const dot = useMemo(() => count > 0, [count]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-full hover:bg-card/70" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {dot ? (
            <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-primary" />
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Notifications</p>
          <Badge variant="secondary" className="rounded-full">
            {count}
          </Badge>
        </div>
        <div className="max-h-80 divide-y divide-border/60 overflow-y-auto">
          {count === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">You're all caught up ✨</div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-card/50">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-panel">
                  <n.icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{n.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{n.description}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

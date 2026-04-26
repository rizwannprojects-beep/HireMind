import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  delta?: { value: string; positive?: boolean };
  accentClass?: string;
  index?: number;
}

function useCountUp(target: number, duration = 900) {
  const [n, setN] = useState(0);
  const startRef = useRef<number | null>(null);
  useEffect(() => {
    let raf: number;
    const step = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const progress = Math.min(1, (t - startRef.current) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setN(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    startRef.current = null;
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return n;
}

export function StatCard({ label, value, description, icon: Icon, delta, accentClass, index = 0 }: StatCardProps) {
  const numeric = typeof value === "number" ? value : Number(value);
  const isNumber = !Number.isNaN(numeric) && typeof value !== "string";
  const animated = useCountUp(isNumber ? numeric : 0);
  const display = isNumber ? animated : value;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative rounded-xl border border-border/60 bg-card p-5 transition-colors hover:border-border",
        accentClass,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
      </div>
      <p className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground">
        {display}
      </p>
      <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-muted-foreground">{description}</p>
      {delta ? (
        <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium">
          <span className={cn(delta.positive ? "text-success" : "text-destructive")}>{delta.value}</span>
        </div>
      ) : null}
    </motion.div>
  );
}

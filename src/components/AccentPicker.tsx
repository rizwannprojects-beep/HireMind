import { Check, Palette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

export function AccentPicker({ compact = false }: { compact?: boolean }) {
  const { presets, accent, setAccent } = useTheme();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? "icon" : "default"}
          className={cn(
            "rounded-full hover:bg-card/70",
            !compact && "gap-2 px-3",
          )}
          aria-label="Pick accent color"
        >
          <span
            className="inline-block h-4 w-4 rounded-full ring-2 ring-background shadow-card"
            style={{ background: `linear-gradient(135deg, hsl(${accent.primary}), hsl(${accent.glow}))` }}
          />
          {!compact && <span className="text-sm">Accent</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-4">
        <div className="flex items-center gap-2 pb-3">
          <Palette className="h-4 w-4 text-primary" />
          <p className="text-sm font-medium text-foreground">Accent color</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {presets.map((preset) => {
            const active = preset.id === accent.id;
            return (
              <button
                key={preset.id}
                onClick={() => setAccent(preset.id)}
                className={cn(
                  "group relative flex aspect-square items-center justify-center rounded-xl border transition-all",
                  active ? "border-foreground/40 shadow-card" : "border-border/60 hover:border-foreground/20",
                )}
                aria-label={`Use ${preset.label} accent`}
                title={preset.label}
              >
                <span
                  className="h-8 w-8 rounded-lg shadow-card"
                  style={{ background: `linear-gradient(135deg, hsl(${preset.primary}), hsl(${preset.glow}))` }}
                />
                {active ? (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-background text-foreground shadow-card">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Your choice is saved locally and applies across the app.
        </p>
      </PopoverContent>
    </Popover>
  );
}

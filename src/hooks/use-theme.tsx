import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemeMode = "light" | "dark";

export interface AccentPreset {
  id: string;
  label: string;
  primary: string; // "H S% L%"
  glow: string;
  swatch: string; // hex for picker
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: "indigo", label: "Indigo", primary: "229 84% 60%", glow: "268 84% 70%", swatch: "#4f5dff" },
  { id: "violet", label: "Violet", primary: "268 84% 64%", glow: "292 84% 70%", swatch: "#8b5cf6" },
  { id: "emerald", label: "Emerald", primary: "160 70% 42%", glow: "188 78% 50%", swatch: "#10b981" },
  { id: "rose", label: "Rose", primary: "346 84% 58%", glow: "16 88% 64%", swatch: "#f43f5e" },
  { id: "amber", label: "Amber", primary: "32 95% 54%", glow: "12 92% 60%", swatch: "#f59e0b" },
  { id: "sky", label: "Sky", primary: "201 92% 50%", glow: "188 86% 56%", swatch: "#0ea5e9" },
];

interface ThemeContextValue {
  mode: ThemeMode;
  accentId: string;
  accent: AccentPreset;
  presets: AccentPreset[];
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setAccent: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY_MODE = "hm.theme.mode";
const STORAGE_KEY_ACCENT = "hm.theme.accent";

function getInitialMode(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  const stored = localStorage.getItem(STORAGE_KEY_MODE) as ThemeMode | null;
  if (stored === "light" || stored === "dark") return stored;
  return "dark";
}

function getInitialAccent(): string {
  if (typeof window === "undefined") return "indigo";
  return localStorage.getItem(STORAGE_KEY_ACCENT) || "indigo";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getInitialMode);
  const [accentId, setAccentId] = useState<string>(getInitialAccent);

  const accent = useMemo(
    () => ACCENT_PRESETS.find((p) => p.id === accentId) ?? ACCENT_PRESETS[0],
    [accentId],
  );

  // Apply mode
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", mode === "dark");
    localStorage.setItem(STORAGE_KEY_MODE, mode);
  }, [mode]);

  // Apply accent CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary", accent.primary);
    root.style.setProperty("--primary-glow", accent.glow);
    root.style.setProperty("--ring", accent.primary);
    localStorage.setItem(STORAGE_KEY_ACCENT, accent.id);
  }, [accent]);

  const setMode = useCallback((m: ThemeMode) => setModeState(m), []);
  const toggleMode = useCallback(() => setModeState((m) => (m === "dark" ? "light" : "dark")), []);
  const setAccent = useCallback((id: string) => setAccentId(id), []);

  const value = useMemo(
    () => ({ mode, accentId, accent, presets: ACCENT_PRESETS, setMode, toggleMode, setAccent }),
    [mode, accentId, accent, setMode, toggleMode, setAccent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}

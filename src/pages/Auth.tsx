import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrainCircuit, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/use-auth";
import {
  mapAuthError,
  requestPasswordReset,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
} from "@/services/auth";

type Mode = "signin" | "signup" | "forgot";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean; name?: boolean }>({});
  const redirectPath = useMemo(() => searchParams.get("redirect") || "/dashboard", [searchParams]);

  // Redirect once authenticated.
  useEffect(() => {
    if (!loading && user) {
      navigate(redirectPath, { replace: true });
    }
  }, [loading, navigate, redirectPath, user]);

  // Reset Google loading state if user comes back to the tab without completing OAuth.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") setGoogleLoading(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Live validation
  const emailError = touched.email && !EMAIL_RE.test(email.trim()) ? "Enter a valid email address." : "";
  const passwordError =
    mode !== "forgot" && touched.password && password.length > 0 && password.length < 8
      ? "Password must be at least 8 characters."
      : "";
  const nameError = mode === "signup" && touched.name && name.trim().length < 2 ? "Please enter your name." : "";

  const formInvalid =
    !EMAIL_RE.test(email.trim()) ||
    (mode !== "forgot" && password.length < 8) ||
    (mode === "signup" && name.trim().length < 2);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched({ email: true, password: true, name: true });
    if (formInvalid && mode !== "forgot") return;
    if (mode === "forgot" && !EMAIL_RE.test(email.trim())) return;

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const result = await signUpWithPassword(name.trim(), email.trim(), password);
        if (result.session) {
          toast.success("Welcome to HireMind", { description: "Your workspace is ready." });
          navigate(redirectPath, { replace: true });
        } else {
          // Auto-confirm is on, so sign-in should succeed immediately.
          try {
            await signInWithPassword(email.trim(), password);
            toast.success("Welcome to HireMind", { description: "Your workspace is ready." });
            navigate(redirectPath, { replace: true });
          } catch {
            toast.success("Account created", {
              description: "Check your inbox to verify your email, then sign in.",
            });
            setMode("signin");
          }
        }
      } else if (mode === "signin") {
        await signInWithPassword(email.trim(), password);
        toast.success("Welcome back", { description: "Opening your HireMind workspace." });
        navigate(redirectPath, { replace: true });
      } else {
        await requestPasswordReset(email.trim());
        toast.success("Password reset sent", {
          description: "If an account exists for this email, you'll receive a link shortly.",
        });
        setMode("signin");
      }
    } catch (error) {
      console.error("[auth] submit error", error);
      toast.error(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      // Browser will redirect; if it doesn't within a moment, reset state.
      setTimeout(() => setGoogleLoading(false), 8000);
    } catch (error) {
      console.error("[auth] google error", error);
      setGoogleLoading(false);
      toast.error(mapAuthError(error));
    }
  };

  const headingTitle =
    mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";
  const headingSub =
    mode === "signup"
      ? "Start with email, then jump into your personalized career workspace."
      : mode === "forgot"
        ? "Enter your email and we'll send you a secure reset link."
        : "Sign in to continue your resume, interview, and pipeline workflows.";
  const submitLabel =
    mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in";

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.18),transparent_36%),radial-gradient(circle_at_bottom_right,hsl(var(--accent)/0.14),transparent_32%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-4 py-8 lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
        <section className="flex flex-col justify-between gap-10">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 font-heading text-xl font-semibold text-foreground">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/60 bg-card/70 shadow-card">
                <BrainCircuit className="h-5 w-5 text-primary" />
              </span>
              HireMind
            </Link>
            <ThemeToggle />
          </div>

          <div className="max-w-xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-2 text-xs uppercase tracking-[0.22em] text-primary shadow-card backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              AI career operating system
            </div>
            <div className="space-y-4">
              <h1 className="font-heading text-4xl font-semibold leading-tight text-foreground md:text-6xl">
                Turn your resume into <span className="gradient-text">job offers</span>
              </h1>
              <p className="max-w-lg text-base leading-7 text-muted-foreground md:text-lg">
                Analyze your resume, practice smarter interviews, and manage every opportunity from one premium workspace.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["ATS analysis", "Real PDF parsing and secure uploads"],
                ["Interview copilot", "One-question chat with browser voice input"],
                ["Pipeline control", "Drag jobs across your hiring funnel"],
              ].map(([title, desc]) => (
                <div key={title} className="glass rounded-3xl border border-border/60 p-4 shadow-card">
                  <p className="font-medium text-foreground">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="glass rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8">
          <div className="mb-8 space-y-2 text-center">
            <h2 className="font-heading text-3xl font-semibold text-foreground">{headingTitle}</h2>
            <p className="text-sm leading-6 text-muted-foreground">{headingSub}</p>
          </div>

          <div className="space-y-4">
            {mode !== "forgot" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-center rounded-xl border-border/70 bg-card/50"
                  onClick={handleGoogle}
                  disabled={googleLoading || submitting}
                >
                  {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4 text-primary" />}
                  Continue with Google
                </Button>

                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  <span className="h-px flex-1 bg-border/70" />
                  or with email
                  <span className="h-px flex-1 bg-border/70" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    placeholder="Avery Johnson"
                    autoComplete="name"
                    aria-invalid={!!nameError}
                    required
                  />
                  {nameError && <p className="text-xs text-destructive">{nameError}</p>}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={!!emailError}
                  required
                />
                {emailError && <p className="text-xs text-destructive">{emailError}</p>}
              </div>

              {mode !== "forgot" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-xs font-medium text-primary transition-opacity hover:opacity-80"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                      placeholder="At least 8 characters"
                      minLength={8}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      aria-invalid={!!passwordError}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
                </div>
              )}

              <Button
                type="submit"
                className="gradient-bg h-11 w-full rounded-xl text-primary-foreground shadow-elevated"
                disabled={submitting || googleLoading}
              >
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {submitLabel}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setMode("signin")} className="font-medium text-primary transition-opacity hover:opacity-80">
                  Sign in
                </button>
              </>
            ) : mode === "signin" ? (
              <>
                Need an account?{" "}
                <button type="button" onClick={() => setMode("signup")} className="font-medium text-primary transition-opacity hover:opacity-80">
                  Sign up
                </button>
              </>
            ) : (
              <>
                Remembered it?{" "}
                <button type="button" onClick={() => setMode("signin")} className="font-medium text-primary transition-opacity hover:opacity-80">
                  Back to sign in
                </button>
              </>
            )}
          </p>
        </section>
      </div>
    </div>
  );
};

export default Auth;

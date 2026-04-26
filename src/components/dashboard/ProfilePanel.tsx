import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateProfile } from "@/services/auth";
import { useAuth } from "@/hooks/use-auth";

const experienceLevels = ["Entry level", "Mid level", "Senior", "Lead"];

export function ProfilePanel() {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    headline: "",
    target_role: "",
    experience_level: "",
  });

  useEffect(() => {
    setForm({
      full_name: profile?.full_name ?? "",
      headline: profile?.headline ?? "",
      target_role: profile?.target_role ?? "",
      experience_level: profile?.experience_level ?? "",
    });
  }, [profile]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("You must be signed in.");
      return updateProfile(user.id, {
        full_name: form.full_name,
        headline: form.headline,
        target_role: form.target_role,
        experience_level: form.experience_level || null,
        onboarding_complete: true,
      });
    },
    onSuccess: async () => {
      await refreshProfile();
      toast.success("Profile updated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not save your profile.");
    },
  });

  return (
    <section className="glass rounded-3xl border border-border/60 p-6 shadow-card">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-primary">Profile</p>
          <h3 className="mt-2 font-heading text-2xl font-semibold">Fine-tune your career signal</h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Keep your role target, headline, and experience up to date so your analysis and practice feedback stay relevant.
          </p>
        </div>
        <div className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-border/60 bg-gradient-panel md:flex">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Full name</label>
          <Input value={form.full_name} onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Target role</label>
          <Input value={form.target_role} onChange={(e) => setForm((prev) => ({ ...prev, target_role: e.target.value }))} placeholder="Senior Product Designer" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium text-foreground">Headline</label>
          <Textarea
            rows={3}
            value={form.headline}
            onChange={(e) => setForm((prev) => ({ ...prev, headline: e.target.value }))}
            placeholder="Outcome-focused builder with strong product intuition and execution depth."
          />
        </div>
        <div className="space-y-2 md:max-w-xs">
          <label className="text-sm font-medium text-foreground">Experience level</label>
          <Select value={form.experience_level} onValueChange={(value) => setForm((prev) => ({ ...prev, experience_level: value }))}>
            <SelectTrigger>
              <SelectValue placeholder="Select level" />
            </SelectTrigger>
            <SelectContent>
              {experienceLevels.map((level) => (
                <SelectItem key={level} value={level}>
                  {level}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="gradient-bg text-primary-foreground shadow-elevated">
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save profile
        </Button>
      </div>
    </section>
  );
}

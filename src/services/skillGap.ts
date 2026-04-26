import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type SkillGap = Tables<"skill_gaps">;
export type LearningSuggestion = {
  skill: string;
  resource: string;
  type: "course" | "book" | "project" | "certification";
  duration: string;
};

export async function listSkillGaps(limit = 10) {
  const { data, error } = await supabase
    .from("skill_gaps").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function analyzeSkillGap(input: {
  userId: string;
  targetRole: string;
  resumeText: string;
}) {
  const { data, error } = await supabase.functions.invoke("skill-gap", {
    body: { targetRole: input.targetRole, resumeText: input.resumeText },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  const { data: created, error: insertError } = await supabase
    .from("skill_gaps").insert({
      user_id: input.userId,
      target_role: input.targetRole,
      current_skills: data.current_skills ?? [],
      missing_skills: data.missing_skills ?? [],
      strengths: data.strengths ?? [],
      learning_suggestions: data.learning_suggestions ?? [],
      readiness_score: data.readiness_score ?? 0,
    }).select("*").single();
  if (insertError) throw insertError;

  logActivity({
    user_id: input.userId,
    type: "skill_gap_analyzed",
    title: `Skill gap for ${input.targetRole}`,
    description: `Readiness ${data.readiness_score ?? 0}/100`,
    entity_id: created.id,
    entity_type: "skill_gap",
    metadata: { readiness_score: data.readiness_score ?? 0 },
  }).catch(() => undefined);

  return created;
}

export async function deleteSkillGap(id: string) {
  const { error } = await supabase.from("skill_gaps").delete().eq("id", id);
  if (error) throw error;
}

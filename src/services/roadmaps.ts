import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type CareerRoadmap = Tables<"career_roadmaps">;
export type Milestone = {
  month: number;
  title: string;
  description: string;
  skills: string[];
  deliverables: string[];
  category: "learning" | "project" | "networking" | "job-search" | "certification";
};

export async function listRoadmaps(limit = 5) {
  const { data, error } = await supabase
    .from("career_roadmaps").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function generateRoadmap(input: {
  userId: string;
  goal: string;
  horizonMonths: number;
  currentRole?: string;
  resumeText?: string;
}) {
  const { data, error } = await supabase.functions.invoke("career-roadmap", {
    body: {
      goal: input.goal,
      horizonMonths: input.horizonMonths,
      currentRole: input.currentRole ?? "",
      resumeText: input.resumeText ?? "",
    },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  const { data: created, error: insertError } = await supabase
    .from("career_roadmaps").insert({
      user_id: input.userId,
      goal: input.goal,
      horizon_months: input.horizonMonths,
      summary: data.summary ?? null,
      milestones: data.milestones ?? [],
    }).select("*").single();
  if (insertError) throw insertError;

  logActivity({
    user_id: input.userId,
    type: "roadmap_generated",
    title: `Roadmap: ${input.goal}`,
    description: `${input.horizonMonths}-month plan with ${(data.milestones ?? []).length} milestones`,
    entity_id: created.id,
    entity_type: "career_roadmap",
    metadata: { horizon_months: input.horizonMonths },
  }).catch(() => undefined);

  return created;
}

export async function deleteRoadmap(id: string) {
  const { error } = await supabase.from("career_roadmaps").delete().eq("id", id);
  if (error) throw error;
}

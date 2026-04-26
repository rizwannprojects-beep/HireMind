import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type Portfolio = Tables<"portfolios">;
export type PortfolioProject = { name: string; description: string; tech: string[]; link: string | null };
export type PortfolioExperience = { company: string; role: string; period: string; highlights: string[] };

export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || `user-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getMyPortfolio(userId: string) {
  const { data, error } = await supabase
    .from("portfolios").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPortfolioBySlug(slug: string) {
  const { data, error } = await supabase
    .from("portfolios").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data;
}

export async function generatePortfolio(input: {
  userId: string;
  fullName: string;
  resumeText: string;
}) {
  const { data, error } = await supabase.functions.invoke("portfolio-generate", {
    body: { fullName: input.fullName, resumeText: input.resumeText },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  const baseSlug = slugify(input.fullName);
  let slug = baseSlug;
  // ensure uniqueness
  for (let i = 0; i < 5; i++) {
    const { data: existing } = await supabase.from("portfolios").select("id,user_id").eq("slug", slug).maybeSingle();
    if (!existing || existing.user_id === input.userId) break;
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const payload = {
    user_id: input.userId,
    slug,
    full_name: input.fullName,
    headline: data.headline ?? "",
    about: data.about ?? "",
    email: data.email ?? null,
    location: data.location ?? null,
    skills: data.skills ?? [],
    projects: data.projects ?? [],
    experience: data.experience ?? [],
    socials: {},
    theme: "midnight",
  };

  const { data: saved, error: upsertError } = await supabase
    .from("portfolios").upsert(payload, { onConflict: "user_id" }).select("*").single();
  if (upsertError) throw upsertError;

  logActivity({
    user_id: input.userId,
    type: "portfolio_generated",
    title: `Portfolio published`,
    description: `Live at /p/${saved.slug}`,
    entity_id: saved.id,
    entity_type: "portfolio",
    metadata: { slug: saved.slug },
  }).catch(() => undefined);

  return saved;
}

export async function updatePortfolio(id: string, values: Partial<Portfolio>) {
  const { data, error } = await supabase
    .from("portfolios").update(values).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

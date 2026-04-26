import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type JobListing = Tables<"job_listings">;
export type SavedJob = Tables<"saved_jobs"> & { job: JobListing };

export type JobMatch = JobListing & { matchScore: number; matchReasons: string[] };

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1),
  );
}

export function scoreJobMatch(
  job: JobListing,
  resumeText: string,
  userSkills: string[] = [],
): { score: number; reasons: string[] } {
  const haystack = tokenize(`${resumeText} ${userSkills.join(" ")}`);
  const required = job.required_skills ?? [];
  const nice = job.nice_to_have ?? [];

  const matchedRequired = required.filter((s) => {
    const tokens = s.toLowerCase().split(/\s+/);
    return tokens.every((t) => haystack.has(t));
  });
  const matchedNice = nice.filter((s) => {
    const tokens = s.toLowerCase().split(/\s+/);
    return tokens.every((t) => haystack.has(t));
  });

  const reqScore = required.length ? (matchedRequired.length / required.length) * 80 : 50;
  const niceScore = nice.length ? (matchedNice.length / nice.length) * 20 : 10;
  const score = Math.round(Math.min(100, reqScore + niceScore));

  const reasons: string[] = [];
  if (matchedRequired.length) reasons.push(`Matches ${matchedRequired.length}/${required.length} required skills`);
  if (matchedNice.length) reasons.push(`Bonus: ${matchedNice.slice(0, 3).join(", ")}`);
  const missing = required.filter((s) => !matchedRequired.includes(s));
  if (missing.length) reasons.push(`Gap: ${missing.slice(0, 3).join(", ")}`);

  return { score, reasons };
}

export async function listJobListings(filters?: {
  remote?: boolean;
  experienceLevel?: string;
  search?: string;
}) {
  let query = supabase.from("job_listings").select("*").order("posted_at", { ascending: false });
  if (filters?.remote) query = query.eq("remote", true);
  if (filters?.experienceLevel) query = query.eq("experience_level", filters.experienceLevel);
  if (filters?.search) query = query.or(`role.ilike.%${filters.search}%,company_name.ilike.%${filters.search}%,location.ilike.%${filters.search}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function listSavedJobs() {
  const { data, error } = await supabase
    .from("saved_jobs")
    .select("*, job:job_listings(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SavedJob[];
}

export async function saveJob(input: {
  userId: string;
  jobListingId: string;
  matchScore: number;
  matchReasons: string[];
}) {
  const { data, error } = await supabase.from("saved_jobs").insert({
    user_id: input.userId,
    job_listing_id: input.jobListingId,
    match_score: input.matchScore,
    match_reasons: input.matchReasons,
  }).select("*").single();
  if (error) throw error;
  return data;
}

export async function unsaveJob(id: string) {
  const { error } = await supabase.from("saved_jobs").delete().eq("id", id);
  if (error) throw error;
}

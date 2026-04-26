import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type CoverLetter = Tables<"cover_letters">;

export async function listCoverLetters(limit = 20) {
  const { data, error } = await supabase
    .from("cover_letters")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function generateCoverLetter(input: {
  userId: string;
  jobTitle: string;
  companyName: string;
  jobDescription?: string;
  tone?: "professional" | "enthusiastic" | "concise" | "friendly";
  resumeText?: string;
  applicantName?: string;
  resumeId?: string | null;
}) {
  const { data, error } = await supabase.functions.invoke("cover-letter", {
    body: {
      jobTitle: input.jobTitle,
      companyName: input.companyName,
      jobDescription: input.jobDescription ?? "",
      tone: input.tone ?? "professional",
      resumeText: input.resumeText ?? "",
      applicantName: input.applicantName ?? "",
    },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  const body = typeof data?.body === "string" ? data.body : "";
  if (!body) throw new Error("No cover letter content returned.");

  const payload: TablesInsert<"cover_letters"> = {
    user_id: input.userId,
    job_title: input.jobTitle,
    company_name: input.companyName,
    job_description: input.jobDescription ?? null,
    tone: input.tone ?? "professional",
    body,
    resume_id: input.resumeId ?? null,
  };
  const { data: created, error: insertError } = await supabase
    .from("cover_letters").insert(payload).select("*").single();
  if (insertError) throw insertError;

  logActivity({
    user_id: input.userId,
    type: "cover_letter_generated",
    title: `Cover letter for ${input.companyName}`,
    description: `${input.jobTitle} · ${input.tone ?? "professional"} tone`,
    entity_id: created.id,
    entity_type: "cover_letter",
    metadata: { tone: input.tone ?? "professional" },
  }).catch(() => undefined);

  return created;
}

export async function updateCoverLetter(id: string, body: string) {
  const { data, error } = await supabase
    .from("cover_letters").update({ body }).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteCoverLetter(id: string) {
  const { error } = await supabase.from("cover_letters").delete().eq("id", id);
  if (error) throw error;
}

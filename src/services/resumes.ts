import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();

export type Resume = Tables<"resumes">;

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function baseTitle(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
}

async function extractText(file: File) {
  const buffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: buffer }).promise;
  const pages = await Promise.all(
    Array.from({ length: pdf.numPages }, async (_, index) => {
      const page = await pdf.getPage(index + 1);
      const content = await page.getTextContent();
      return content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    }),
  );

  return pages.join("\n").trim();
}

export async function listResumes(limit = 6) {
  const { data, error } = await supabase
    .from("resumes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function uploadAndAnalyzeResume({
  file,
  userId,
  targetRole,
}: {
  file: File;
  userId: string;
  targetRole?: string | null;
}) {
  const parsedText = await extractText(file);

  if (!parsedText) {
    throw new Error("We could not extract text from this PDF. Please upload a text-based resume PDF.");
  }

  const filePath = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const title = baseTitle(file.name) || "Resume";

  const upload = await supabase.storage.from("resumes").upload(filePath, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || "application/pdf",
  });

  if (upload.error) throw upload.error;

  const insertPayload: TablesInsert<"resumes"> = {
    user_id: userId,
    title,
    file_name: file.name,
    file_path: filePath,
    file_size_bytes: file.size,
    parsed_text: parsedText,
    analysis_status: "analyzing",
  };

  const { data: created, error: insertError } = await supabase.from("resumes").insert(insertPayload).select("*").single();
  if (insertError) throw insertError;

  await logActivity({
    user_id: userId,
    type: "resume_uploaded",
    title: `Uploaded ${title}`,
    description: "Resume securely stored and queued for ATS analysis.",
    entity_id: created.id,
    entity_type: "resume",
    metadata: { file_name: file.name },
  }).catch(() => undefined);

  const { data, error } = await supabase.functions.invoke("analyze-resume", {
    body: {
      resumeId: created.id,
      parsedText,
      title,
      targetRole: targetRole ?? null,
    },
  });

  if (error) {
    await supabase.from("resumes").update({ analysis_status: "failed" }).eq("id", created.id);
    throw error;
  }

  const resume = (data?.resume as Resume | undefined) ?? created;

  await logActivity({
    user_id: userId,
    type: "resume_analyzed",
    title: `Scored ${title}`,
    description: `ATS score: ${resume.ats_score ?? "Pending"}`,
    entity_id: created.id,
    entity_type: "resume",
    metadata: { ats_score: resume.ats_score ?? null },
  }).catch(() => undefined);

  return resume;
}

import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { logActivity } from "@/services/activity";

export type Job = Tables<"jobs">;
export type JobStatus = Enums<"job_status">;

type CreateJobInput = Pick<TablesInsert<"jobs">, "user_id" | "company_name" | "role"> &
  Partial<Pick<TablesInsert<"jobs">, "status" | "location" | "notes" | "job_url" | "applied_at" | "board_position">>;

function swallowActivityError(promise: Promise<void>) {
  promise.catch(() => undefined);
}

export async function listJobs() {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .order("status", { ascending: true })
    .order("board_position", { ascending: true })
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function createJob(input: CreateJobInput) {
  const payload: TablesInsert<"jobs"> = {
    user_id: input.user_id,
    company_name: input.company_name,
    role: input.role,
    status: input.status ?? "applied",
    location: input.location ?? null,
    notes: input.notes ?? null,
    job_url: input.job_url ?? null,
    applied_at: input.applied_at ?? null,
    board_position: input.board_position ?? 0,
  };

  const { data, error } = await supabase.from("jobs").insert(payload).select("*").single();
  if (error) throw error;

  swallowActivityError(
    logActivity({
      user_id: input.user_id,
      type: "job_created",
      title: `Added ${input.company_name}`,
      description: `${input.role} moved into your pipeline.`,
      entity_id: data.id,
      entity_type: "job",
      metadata: { status: data.status },
    }),
  );

  return data;
}

export async function updateJob(id: string, values: TablesUpdate<"jobs">) {
  const { data, error } = await supabase.from("jobs").update(values).eq("id", id).select("*").single();
  if (error) throw error;

  swallowActivityError(
    logActivity({
      user_id: data.user_id,
      type: "job_updated",
      title: `Updated ${data.company_name}`,
      description: `${data.role} is now in ${data.status}.`,
      entity_id: data.id,
      entity_type: "job",
      metadata: { status: data.status },
    }),
  );

  return data;
}

export async function reorderJobs(updates: Array<{ id: string; status: JobStatus; board_position: number }>) {
  const results = await Promise.all(
    updates.map(({ id, status, board_position }) =>
      supabase.from("jobs").update({ status, board_position }).eq("id", id).select("id").single(),
    ),
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;
}

export async function deleteJob(job: Pick<Job, "id" | "user_id" | "company_name" | "role">) {
  const { error } = await supabase.from("jobs").delete().eq("id", job.id);
  if (error) throw error;

  swallowActivityError(
    logActivity({
      user_id: job.user_id,
      type: "job_deleted",
      title: `Removed ${job.company_name}`,
      description: `${job.role} was removed from your tracker.`,
      entity_id: job.id,
      entity_type: "job",
      metadata: {},
    }),
  );
}

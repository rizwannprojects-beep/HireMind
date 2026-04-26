import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, Tables } from "@/integrations/supabase/types";

export type ActivityEvent = Tables<"activity_events">;

export async function listActivityEvents(limit = 8) {
  const { data, error } = await supabase
    .from("activity_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function logActivity(event: Omit<TablesInsert<"activity_events">, "id" | "created_at">) {
  const { error } = await supabase.from("activity_events").insert(event);
  if (error) throw error;
}

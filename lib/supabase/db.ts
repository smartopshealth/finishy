import { supabase } from "./client";
import type { RevisionRound, RevisionEntry } from "../types";

// ── Revision Rounds ──────────────────────────────────────────────

export async function fetchRevisionRounds(manuscriptId: string) {
  const { data, error } = await supabase
    .from("revision_rounds")
    .select("*")
    .eq("manuscript_id", manuscriptId)
    .order("round_number", { ascending: true });

  if (error) throw error;
  return data as RevisionRound[];
}

export async function createRevisionRound(
  manuscriptId: string,
  label: string,
  roundNumber: number
) {
  const { data, error } = await supabase
    .from("revision_rounds")
    .insert({ manuscript_id: manuscriptId, label, round_number: roundNumber })
    .select()
    .single();

  if (error) throw error;
  return data as RevisionRound;
}

export async function deleteRevisionRound(roundId: string) {
  const { error } = await supabase
    .from("revision_rounds")
    .delete()
    .eq("id", roundId);

  if (error) throw error;
}

// ── Revision Entries ─────────────────────────────────────────────

export async function fetchRevisionEntries(roundId: string) {
  const { data, error } = await supabase
    .from("revision_entries")
    .select("*")
    .eq("round_id", roundId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data as RevisionEntry[];
}

export async function createRevisionEntries(
  entries: Omit<RevisionEntry, "id" | "revised_at" | "created_at">[]
) {
  const { data, error } = await supabase
    .from("revision_entries")
    .insert(entries)
    .select();

  if (error) throw error;
  return data as RevisionEntry[];
}

export async function updateRevisionEntry(
  entryId: string,
  updates: Partial<Pick<RevisionEntry, "status" | "notes" | "content_snapshot" | "revised_at">>
) {
  const { data, error } = await supabase
    .from("revision_entries")
    .update(updates)
    .eq("id", entryId)
    .select()
    .single();

  if (error) throw error;
  return data as RevisionEntry;
}

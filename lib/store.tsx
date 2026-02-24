"use client";

import useSWR, { mutate } from "swr";
import {
  fetchRevisionRounds,
  fetchRevisionEntries,
  createRevisionRound,
  createRevisionEntries,
  updateRevisionEntry,
  deleteRevisionRound,
} from "./supabase/db";
import type { RevisionEntry } from "./types";

// ── SWR Hooks ────────────────────────────────────────────────────

export function useRevisionRounds(manuscriptId: string | undefined) {
  return useSWR(
    manuscriptId ? ["revision-rounds", manuscriptId] : null,
    () => fetchRevisionRounds(manuscriptId!)
  );
}

export function useRevisionEntries(roundId: string | undefined) {
  return useSWR(
    roundId ? ["revision-entries", roundId] : null,
    () => fetchRevisionEntries(roundId!)
  );
}

// ── Dispatch Actions ─────────────────────────────────────────────

export async function dispatchCreateRound(
  manuscriptId: string,
  label: string,
  roundNumber: number,
  chapters: { id: string }[]
) {
  const round = await createRevisionRound(manuscriptId, label, roundNumber);

  // Create a pending entry for each chapter
  const entries = chapters.map((ch) => ({
    round_id: round.id,
    manuscript_id: manuscriptId,
    chapter_id: ch.id,
    status: "pending" as const,
    notes: null,
    content_snapshot: null,
  }));
  await createRevisionEntries(entries);

  // Revalidate caches
  mutate(["revision-rounds", manuscriptId]);
  mutate(["revision-entries", round.id]);

  return round;
}

export async function dispatchUpdateEntry(
  entry: RevisionEntry,
  updates: Partial<Pick<RevisionEntry, "status" | "notes" | "content_snapshot">>
) {
  const finalUpdates = {
    ...updates,
    revised_at: updates.status === "revised" ? new Date().toISOString() : entry.revised_at,
  };

  const updated = await updateRevisionEntry(entry.id, finalUpdates);
  mutate(["revision-entries", entry.round_id]);
  return updated;
}

export async function dispatchDeleteRound(roundId: string, manuscriptId: string) {
  await deleteRevisionRound(roundId);
  mutate(["revision-rounds", manuscriptId]);
}

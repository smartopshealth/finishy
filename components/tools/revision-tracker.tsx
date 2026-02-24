"use client";

import { useState, useCallback } from "react";
import { ClipboardCheck, Plus, ChevronDown, Save, FileText, Loader2 } from "lucide-react";
import {
  useRevisionRounds,
  useRevisionEntries,
  dispatchCreateRound,
  dispatchUpdateEntry,
  dispatchDeleteRound,
} from "@/lib/store";
import type { RevisionEntry, Chapter } from "@/lib/types";

// ── Status helpers ───────────────────────────────────────────────

const STATUS_CYCLE: RevisionEntry["status"][] = ["pending", "in_progress", "revised"];

const STATUS_STYLES: Record<RevisionEntry["status"], { bg: string; text: string; label: string }> = {
  pending: { bg: "bg-gray-100", text: "text-gray-600", label: "Pending" },
  in_progress: { bg: "bg-amber-100", text: "text-amber-700", label: "In Progress" },
  revised: { bg: "bg-green-100", text: "text-green-700", label: "Revised" },
};

function nextStatus(current: RevisionEntry["status"]): RevisionEntry["status"] {
  const idx = STATUS_CYCLE.indexOf(current);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

// ── Props ────────────────────────────────────────────────────────

interface RevisionTrackerProps {
  manuscriptId: string;
  chapters: Chapter[];
}

// ── Component ────────────────────────────────────────────────────

export default function RevisionTracker({ manuscriptId, chapters }: RevisionTrackerProps) {
  const { data: rounds, isLoading: roundsLoading } = useRevisionRounds(manuscriptId);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null);
  const [creatingRound, setCreatingRound] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  // Auto-select first round once loaded
  const activeRoundId = selectedRoundId ?? rounds?.[rounds.length - 1]?.id ?? null;
  const { data: entries, isLoading: entriesLoading } = useRevisionEntries(activeRoundId ?? undefined);

  // ── Create round ────────────────────────────────────────────

  const handleCreateRound = useCallback(async () => {
    if (!newLabel.trim()) return;
    const roundNumber = (rounds?.length ?? 0) + 1;
    const round = await dispatchCreateRound(manuscriptId, newLabel.trim(), roundNumber, chapters);
    setSelectedRoundId(round.id);
    setNewLabel("");
    setCreatingRound(false);
  }, [manuscriptId, newLabel, rounds, chapters]);

  // ── Toggle status ───────────────────────────────────────────

  const handleToggleStatus = useCallback(async (entry: RevisionEntry) => {
    await dispatchUpdateEntry(entry, { status: nextStatus(entry.status) });
  }, []);

  // ── Save notes ──────────────────────────────────────────────

  const handleSaveNotes = useCallback(async (entry: RevisionEntry, notes: string) => {
    await dispatchUpdateEntry(entry, { notes });
  }, []);

  // ── Save snapshot ───────────────────────────────────────────

  const handleSaveSnapshot = useCallback(
    async (entry: RevisionEntry) => {
      const chapter = chapters.find((c) => c.id === entry.chapter_id);
      if (!chapter) return;
      await dispatchUpdateEntry(entry, { content_snapshot: chapter.content });
    },
    [chapters]
  );

  // ── Progress ────────────────────────────────────────────────

  const revisedCount = entries?.filter((e) => e.status === "revised").length ?? 0;
  const totalCount = entries?.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((revisedCount / totalCount) * 100) : 0;

  // ── Lookup helper ───────────────────────────────────────────

  const chapterTitle = (chapterId: string) =>
    chapters.find((c) => c.id === chapterId)?.title ?? "Untitled Chapter";

  const chapterWordCount = (chapterId: string) => {
    const ch = chapters.find((c) => c.id === chapterId);
    return ch ? ch.content.split(/\s+/).filter(Boolean).length : 0;
  };

  // ── Render ──────────────────────────────────────────────────

  if (roundsLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading revision data...
      </div>
    );
  }

  // Empty state
  if (!rounds || rounds.length === 0) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <ClipboardCheck className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-semibold">Revision Tracker</h2>
        </div>

        <div className="border border-dashed border-gray-300 rounded-lg p-8 text-center">
          <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">No revision rounds yet.</p>

          {!creatingRound ? (
            <button
              onClick={() => setCreatingRound(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Start your first revision round
            </button>
          ) : (
            <div className="flex items-center gap-2 justify-center">
              <input
                autoFocus
                type="text"
                placeholder="e.g. Draft 2"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateRound()}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleCreateRound}
                disabled={!newLabel.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors text-sm"
              >
                Create
              </button>
              <button
                onClick={() => setCreatingRound(false)}
                className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main view
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <ClipboardCheck className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-semibold">Revision Tracker</h2>
      </div>

      {/* Round selector + New Round */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative">
          <select
            value={activeRoundId ?? ""}
            onChange={(e) => setSelectedRoundId(e.target.value)}
            className="appearance-none border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {rounds.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {!creatingRound ? (
          <button
            onClick={() => setCreatingRound(true)}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Round
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <input
              autoFocus
              type="text"
              placeholder="Round label..."
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateRound()}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleCreateRound}
              disabled={!newLabel.trim()}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              Create
            </button>
            <button
              onClick={() => { setCreatingRound(false); setNewLabel(""); }}
              className="px-2 py-2 text-gray-500 hover:text-gray-700 text-sm"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
          <span>
            {revisedCount} of {totalCount} chapters revised
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Chapter list */}
      {entriesLoading ? (
        <div className="flex items-center gap-2 text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading chapters...
        </div>
      ) : (
        <div className="space-y-2">
          {entries?.map((entry) => {
            const style = STATUS_STYLES[entry.status];
            const isExpanded = expandedEntryId === entry.id;

            return (
              <div
                key={entry.id}
                className="border border-gray-200 rounded-lg overflow-hidden"
              >
                {/* Collapsed row */}
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedEntryId(isExpanded ? null : entry.id)}
                >
                  {/* Status badge — click to cycle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(entry);
                    }}
                    className={`${style.bg} ${style.text} px-2.5 py-1 rounded-full text-xs font-medium hover:opacity-80 transition-opacity whitespace-nowrap`}
                  >
                    {style.label}
                  </button>

                  {/* Chapter title */}
                  <span className="font-medium text-sm flex-1 truncate">
                    {chapterTitle(entry.chapter_id)}
                  </span>

                  {/* Notes indicator */}
                  {entry.notes && (
                    <span className="text-xs text-gray-400 truncate max-w-[140px]">
                      {entry.notes}
                    </span>
                  )}

                  {/* Snapshot badge */}
                  {entry.content_snapshot && (
                    <span className="inline-flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      <FileText className="w-3 h-3" />
                      Snapshot
                    </span>
                  )}

                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                  />
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <ExpandedCard
                    entry={entry}
                    wordCount={chapterWordCount(entry.chapter_id)}
                    onSaveNotes={handleSaveNotes}
                    onSaveSnapshot={handleSaveSnapshot}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Expanded Card (split for cleanliness) ────────────────────────

function ExpandedCard({
  entry,
  wordCount,
  onSaveNotes,
  onSaveSnapshot,
}: {
  entry: RevisionEntry;
  wordCount: number;
  onSaveNotes: (entry: RevisionEntry, notes: string) => Promise<void>;
  onSaveSnapshot: (entry: RevisionEntry) => Promise<void>;
}) {
  const [notes, setNotes] = useState(entry.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [snapshotSaving, setSnapshotSaving] = useState(false);

  const handleBlur = async () => {
    if (notes === (entry.notes ?? "")) return;
    setSaving(true);
    await onSaveNotes(entry, notes);
    setSaving(false);
  };

  const handleSnapshot = async () => {
    setSnapshotSaving(true);
    await onSaveSnapshot(entry);
    setSnapshotSaving(false);
  };

  return (
    <div className="border-t border-gray-200 px-4 py-3 bg-gray-50 space-y-3">
      {/* Notes */}
      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Notes</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleBlur}
          placeholder="e.g. rewrote the opening, cut 500 words..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {saving && (
          <span className="text-xs text-gray-400 flex items-center gap-1 mt-1">
            <Loader2 className="w-3 h-3 animate-spin" /> Saving...
          </span>
        )}
      </div>

      {/* Actions row */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">{wordCount.toLocaleString()} words</span>

        <button
          onClick={handleSnapshot}
          disabled={snapshotSaving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-gray-300 rounded-lg hover:bg-white transition-colors disabled:opacity-50"
        >
          {snapshotSaving ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Save className="w-3 h-3" />
          )}
          {entry.content_snapshot ? "Update Snapshot" : "Save Snapshot"}
        </button>
      </div>

      {/* Snapshot saved badge */}
      {entry.content_snapshot && (
        <p className="text-xs text-green-600">
          Snapshot saved ({entry.content_snapshot.split(/\s+/).filter(Boolean).length.toLocaleString()} words captured)
        </p>
      )}
    </div>
  );
}

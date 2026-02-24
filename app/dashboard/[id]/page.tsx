"use client";

import { useState } from "react";
import { use } from "react";
import {
  ClipboardCheck,
  BarChart3,
  Sparkles,
} from "lucide-react";
import RevisionTracker from "@/components/tools/revision-tracker";
import type { Chapter } from "@/lib/types";

// ── Tool registry ────────────────────────────────────────────────

interface Tool {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: "overview" | "ai";
  tier: "free" | "pro";
}

const TOOL_CATEGORIES: Tool[] = [
  {
    id: "revision-tracker",
    label: "Revision Tracker",
    icon: <ClipboardCheck className="w-4 h-4" />,
    category: "overview",
    tier: "free",
  },
  {
    id: "chapter-strength",
    label: "Chapter Strength",
    icon: <BarChart3 className="w-4 h-4" />,
    category: "overview",
    tier: "free",
  },
  {
    id: "manuscript-cleanup",
    label: "Manuscript Cleanup",
    icon: <Sparkles className="w-4 h-4" />,
    category: "overview",
    tier: "free",
  },
];

// ── Demo data (replace with real fetch) ──────────────────────────

const DEMO_CHAPTERS: Chapter[] = [
  { id: "ch-1", manuscript_id: "demo", title: "Chapter 1: The Beginning", content: "It was a dark and stormy night. The wind howled through the trees as Maya stepped out into the rain.", order: 1 },
  { id: "ch-2", manuscript_id: "demo", title: "Chapter 2: The Discovery", content: "The old map was covered in dust. Maya traced her finger along the faded ink, following a path that led deep into the mountains.", order: 2 },
  { id: "ch-3", manuscript_id: "demo", title: "Chapter 3: Into the Woods", content: "Branches cracked underfoot as she pushed deeper into the forest. The canopy above was so thick that barely any light filtered through.", order: 3 },
  { id: "ch-4", manuscript_id: "demo", title: "Chapter 4: The Cave", content: "The mouth of the cave gaped open like a wound in the hillside. Cold air rushed out, carrying with it the scent of something ancient.", order: 4 },
  { id: "ch-5", manuscript_id: "demo", title: "Chapter 5: What Lies Beneath", content: "Stalactites dripped in the silence. Maya's flashlight caught something glinting in the far wall. She moved closer, heart pounding.", order: 5 },
];

// ── Page Component ───────────────────────────────────────────────

export default function DashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: manuscriptId } = use(params);
  const [activeTool, setActiveTool] = useState("revision-tracker");

  // TODO: Replace with real chapter fetch from Supabase
  const chapters = DEMO_CHAPTERS.map((ch) => ({ ...ch, manuscript_id: manuscriptId }));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Writing Tools</h1>
        <span className="text-sm text-gray-400">Manuscript {manuscriptId.slice(0, 8)}</span>
      </header>

      <div className="flex">
        {/* Sidebar — tool list */}
        <aside className="w-56 bg-white border-r border-gray-200 min-h-[calc(100vh-49px)] p-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Overview
          </p>
          <nav className="space-y-1">
            {TOOL_CATEGORIES.filter((t) => t.category === "overview").map((tool) => (
              <button
                key={tool.id}
                onClick={() => setActiveTool(tool.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeTool === tool.id
                    ? "bg-indigo-50 text-indigo-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tool.icon}
                {tool.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main content — active tool */}
        <main className="flex-1">
          {activeTool === "revision-tracker" && (
            <RevisionTracker manuscriptId={manuscriptId} chapters={chapters} />
          )}
          {activeTool === "chapter-strength" && (
            <div className="p-6 text-gray-400">Chapter Strength — coming soon</div>
          )}
          {activeTool === "manuscript-cleanup" && (
            <div className="p-6 text-gray-400">Manuscript Cleanup — coming soon</div>
          )}
        </main>
      </div>
    </div>
  );
}

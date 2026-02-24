export interface RevisionRound {
  id: string;
  manuscript_id: string;
  label: string;
  round_number: number;
  created_at: string;
}

export interface RevisionEntry {
  id: string;
  round_id: string;
  manuscript_id: string;
  chapter_id: string;
  status: "pending" | "in_progress" | "revised";
  notes: string | null;
  content_snapshot: string | null;
  revised_at: string | null;
  created_at: string;
}

export interface Chapter {
  id: string;
  manuscript_id: string;
  title: string;
  content: string;
  order: number;
}

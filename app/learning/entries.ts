// The learning column: one entry per study note, newest first.
// Every visible string is written twice ({ en, zh }), like the failure log.
// Notes are added here only when Peng writes them. The list starts empty.
export type Text = { en: string; zh: string };

export interface LearningEntry {
  slug: string;
  date: string; // YYYY-MM-DD, when the note was written
  title: Text;
  summary: Text;
  tags: string[];
}

export const ENTRIES: LearningEntry[] = [];

export type EntrySource = "typed" | "voice" | "mixed";

export type TranscriptSegmentInput = {
  text: string;
  startMs: number;
  endMs: number;
  languageHint?: string;
  confidence?: number | null;
};

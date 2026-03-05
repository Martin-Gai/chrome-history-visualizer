"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DictationPanel } from "@/components/dictation-panel";
import type { EntrySource, TranscriptSegmentInput } from "@/types/diary";

type EntryFormProps = {
  mode: "create" | "edit";
  entryId?: string;
  initialTitle?: string | null;
  initialContent?: string;
  initialSource?: EntrySource;
};

export function EntryForm({
  mode,
  entryId,
  initialTitle = "",
  initialContent = "",
  initialSource = "typed"
}: EntryFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle ?? "");
  const [content, setContent] = useState(initialContent);
  const [source, setSource] = useState<EntrySource>(initialSource);
  const [segments, setSegments] = useState<TranscriptSegmentInput[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitLabel = useMemo(() => (mode === "create" ? "Save Entry" : "Update Entry"), [mode]);

  function handleTranscriptUpdate(text: string, transcriptSegments: TranscriptSegmentInput[]) {
    setSegments(transcriptSegments);
    setContent(text);
    setSource((current) => (current === "typed" ? "voice" : "mixed"));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const endpoint = mode === "create" ? "/api/entries" : `/api/entries/${entryId}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const body: Record<string, unknown> = {
        title,
        content
      };

      if (mode === "create") {
        body.source = source;
        body.transcriptSegments = segments;
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string; detail?: string }
          | null;
        const reason = payload?.detail ?? payload?.error ?? "Request failed.";
        throw new Error(`Save failed (${response.status}): ${reason}`);
      }

      const payload = await response.json();
      const id = mode === "create" ? payload.entry.id : entryId;
      router.push(`/entries/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save entry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="block space-y-2">
        <span className="text-sm font-medium">Title (optional)</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded border border-slate-300 px-3 py-2"
          maxLength={200}
          placeholder="A short title"
        />
      </label>

      {mode === "create" ? <DictationPanel onTranscriptUpdate={handleTranscriptUpdate} /> : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium">Diary Content</span>
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setSource((current) => (current === "voice" ? "mixed" : current));
          }}
          className="min-h-52 w-full rounded border border-slate-300 p-3"
          placeholder="Write here, or use voice dictation above."
          required
        />
      </label>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <span className="text-xs text-slate-500">Source type: {source}</span>
      </div>
    </form>
  );
}

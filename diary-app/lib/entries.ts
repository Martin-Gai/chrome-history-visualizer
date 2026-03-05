import type { DiaryEntry, TranscriptSegment } from "@prisma/client";

export type DiaryEntryWithSegments = DiaryEntry & {
  transcriptSegments: TranscriptSegment[];
};

export type GroupedEntries = Array<{
  date: string;
  entries: DiaryEntryWithSegments[];
}>;

export function groupEntriesByDate(entries: DiaryEntryWithSegments[]): GroupedEntries {
  const groups = new Map<string, DiaryEntryWithSegments[]>();
  for (const entry of entries) {
    const key = entry.createdAt.toISOString().slice(0, 10);
    const existing = groups.get(key) ?? [];
    existing.push(entry);
    groups.set(key, existing);
  }

  return [...groups.entries()]
    .sort((a, b) => (a[0] > b[0] ? -1 : 1))
    .map(([date, dayEntries]) => ({
      date,
      entries: dayEntries.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    }));
}

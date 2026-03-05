import Link from "next/link";
import type { DiaryEntry, TranscriptSegment } from "@prisma/client";
import { groupEntriesByDate } from "@/lib/entries";

type TimelineListProps = {
  entries: Array<
    DiaryEntry & {
      transcriptSegments: TranscriptSegment[];
    }
  >;
};

export function TimelineList({ entries }: TimelineListProps) {
  const grouped = groupEntriesByDate(entries);

  if (grouped.length === 0) {
    return <p className="text-sm text-slate-600">No diary entries yet.</p>;
  }

  return (
    <div className="space-y-6">
      {grouped.map((group) => (
        <section key={group.date} className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-700">{group.date}</h2>
          <ul className="space-y-2">
            {group.entries.map((entry) => (
              <li key={entry.id} className="rounded border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-medium text-slate-900">
                      {entry.title?.trim() || "Untitled entry"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {new Date(entry.createdAt).toLocaleTimeString()} | source: {entry.source}
                    </p>
                    <p className="line-clamp-2 text-sm text-slate-700">{entry.content}</p>
                  </div>
                  <Link
                    href={`/entries/${entry.id}`}
                    className="rounded border border-slate-300 px-3 py-1.5 text-sm"
                  >
                    Open
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

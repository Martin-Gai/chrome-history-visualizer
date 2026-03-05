import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EntryForm } from "@/components/entry-form";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";

type EntryDetailPageProps = {
  params: {
    id: string;
  };
};

export default async function EntryDetailPage({ params }: EntryDetailPageProps) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/signin");
  }

  const entry = await db.diaryEntry.findFirst({
    where: {
      id: params.id,
      userId: session.user.id
    },
    include: {
      transcriptSegments: {
        orderBy: {
          startMs: "asc"
        }
      }
    }
  });

  if (!entry) {
    notFound();
  }

  return (
    <section className="space-y-4 rounded border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Entry Details</h1>
        <Link href="/timeline" className="rounded border border-slate-300 px-3 py-2 text-sm">
          Back to Timeline
        </Link>
      </div>

      <p className="text-xs text-slate-500">
        Created: {new Date(entry.createdAt).toLocaleString()} | Updated:{" "}
        {new Date(entry.updatedAt).toLocaleString()} | Source: {entry.source}
      </p>

      <EntryForm
        mode="edit"
        entryId={entry.id}
        initialTitle={entry.title}
        initialContent={entry.content}
        initialSource={entry.source}
      />
    </section>
  );
}

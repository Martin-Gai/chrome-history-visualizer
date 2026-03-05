import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { TimelineList } from "@/components/timeline-list";

export default async function TimelinePage() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/signin");
  }

  const entries = await db.diaryEntry.findMany({
    where: {
      userId: session.user.id
    },
    include: {
      transcriptSegments: {
        orderBy: {
          startMs: "asc"
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Timeline</h1>
        <Link href="/new" className="rounded bg-slate-900 px-4 py-2 text-sm text-white">
          New Entry
        </Link>
      </div>
      <TimelineList entries={entries} />
    </section>
  );
}

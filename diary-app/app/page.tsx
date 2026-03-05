import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getAuthSession();
  if (session?.user?.id) {
    redirect("/timeline");
  }

  return (
    <section className="space-y-6 rounded border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-semibold">Web Diary MVP</h1>
      <p className="text-slate-700">
        Sign in with Google to create and read entries. You can type or use live bilingual voice
        dictation (Chinese + English), then edit before saving.
      </p>
      <div className="flex gap-3">
        <Link href="/signin" className="rounded bg-slate-900 px-4 py-2 text-white">
          Sign In
        </Link>
      </div>
    </section>
  );
}

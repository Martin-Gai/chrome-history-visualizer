import { redirect } from "next/navigation";
import { EntryForm } from "@/components/entry-form";
import { getAuthSession } from "@/lib/auth";

export default async function NewEntryPage() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/signin");
  }

  return (
    <section className="space-y-4 rounded border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">New Diary Entry</h1>
      <EntryForm mode="create" />
    </section>
  );
}

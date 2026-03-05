import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { getAuthSession } from "@/lib/auth";

export default async function SignInPage() {
  const session = await getAuthSession();
  if (session?.user?.id) {
    redirect("/timeline");
  }

  return (
    <section className="mx-auto max-w-md space-y-4 rounded border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Sign In</h1>
      <p className="text-sm text-slate-700">
        Use Google sign-in to access your private diary entries.
      </p>
      <GoogleSignInButton />
    </section>
  );
}

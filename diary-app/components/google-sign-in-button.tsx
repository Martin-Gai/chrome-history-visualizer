"use client";

import { signIn } from "next-auth/react";

export function GoogleSignInButton() {
  return (
    <button
      type="button"
      onClick={() => signIn("google", { callbackUrl: "/timeline" })}
      className="w-full rounded bg-slate-900 px-4 py-2 text-white"
    >
      Continue with Google
    </button>
  );
}

"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      className="rounded border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100"
      onClick={() => signOut({ callbackUrl: "/signin" })}
    >
      Sign Out
    </button>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getAuthSession } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diary App",
  description: "Bilingual diary with voice dictation"
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getAuthSession();

  return (
    <html lang="en">
      <body>
        <main className="mx-auto min-h-screen w-full max-w-4xl px-4 pb-16 pt-8">
          <header className="mb-8 flex items-center justify-between">
            <div className="space-y-1">
              <Link href={session ? "/timeline" : "/"} className="text-xl font-semibold">
                Diary
              </Link>
              <p className="text-sm text-slate-600">
                Private writing with bilingual Chinese/English dictation
              </p>
              {session ? (
                <nav className="flex gap-2 pt-2 text-sm">
                  <Link href="/timeline" className="rounded border border-slate-300 px-3 py-1.5">
                    Timeline
                  </Link>
                  <Link href="/new" className="rounded bg-slate-900 px-3 py-1.5 text-white">
                    New Entry
                  </Link>
                </nav>
              ) : null}
            </div>
            {session ? <SignOutButton /> : null}
          </header>
          {children}
        </main>
      </body>
    </html>
  );
}

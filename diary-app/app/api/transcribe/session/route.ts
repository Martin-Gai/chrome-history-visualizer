import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { createTranscriptionSession } from "@/lib/transcription-store";

export const runtime = "nodejs";

export async function POST() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sessionId = createTranscriptionSession(session.user.id);
  return NextResponse.json({ sessionId });
}

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { finalizeSession } from "@/lib/transcription-store";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const sessionId = body?.sessionId;
  if (typeof sessionId !== "string" || !sessionId) {
    return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  }

  const result = finalizeSession(sessionId, session.user.id);
  if (!result) {
    return NextResponse.json({ error: "Invalid session." }, { status: 404 });
  }

  return NextResponse.json(result);
}

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { transcribeAudioChunk } from "@/lib/transcription";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const audio = formData.get("audio");
    const startMsRaw = formData.get("startMs");
    const endMsRaw = formData.get("endMs");
    const languageHintRaw = formData.get("languageHint");

    if (!(audio instanceof File)) {
      return NextResponse.json({ error: "audio is required." }, { status: 400 });
    }

    const startMs = Number(startMsRaw ?? 0);
    const endMs = Number(endMsRaw ?? startMs);
    const languageHint =
      typeof languageHintRaw === "string" && languageHintRaw.trim()
        ? languageHintRaw.trim()
        : undefined;

    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs < 0 || endMs < 0) {
      return NextResponse.json({ error: "Invalid segment timing." }, { status: 400 });
    }

    if (audio.size === 0) {
      return NextResponse.json({ error: "Empty audio chunk." }, { status: 400 });
    }

    const audioData = await audio.arrayBuffer();
    const transcription = await transcribeAudioChunk({
      data: audioData,
      mimeType: audio.type || "audio/webm",
      language: languageHint
    });

    if (!transcription.text) {
      return NextResponse.json({
        partialText: "",
        segment: null
      });
    }

    const durationMs = transcription.durationMs ?? Math.max(endMs - startMs, 0);
    const segmentEndMs = endMs > startMs ? endMs : startMs + durationMs;
    const segment = {
      text: transcription.text,
      startMs,
      endMs: segmentEndMs,
      languageHint: transcription.language,
      confidence: null
    };

    return NextResponse.json({
      partialText: transcription.text,
      segment
    });
  } catch (error) {
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status?: unknown }).status === "number"
        ? ((error as { status: number }).status ?? 500)
        : 500;
    const detail = error instanceof Error ? error.message : "Unknown transcription error";
    console.error("transcribe_chunk_failed", {
      status,
      message: detail
    });
    return NextResponse.json({ error: "Transcription failed.", detail }, { status });
  }
}

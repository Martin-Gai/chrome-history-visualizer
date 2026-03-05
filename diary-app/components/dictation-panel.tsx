"use client";

import { useEffect, useRef, useState } from "react";
import type { TranscriptSegmentInput } from "@/types/diary";

type DictationPanelProps = {
  onTranscriptUpdate: (text: string, segments: TranscriptSegmentInput[]) => void;
};

type RecordingState = "idle" | "recording" | "stopping";

const CHUNK_MS = 2500;
const RECORDER_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4"
];

export function DictationPanel({ onTranscriptUpdate }: DictationPanelProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [partialText, setPartialText] = useState("");
  const [segments, setSegments] = useState<TranscriptSegmentInput[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tickStartRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderMimeRef = useRef<string>("audio/webm");

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      if (recorderRef.current?.state !== "inactive") {
        recorderRef.current?.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function handleStart() {
    try {
      setError(null);
      if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("This browser does not support microphone capture.");
      }
      if (typeof MediaRecorder === "undefined") {
        throw new Error("This browser does not support MediaRecorder.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = RECORDER_MIME_CANDIDATES.find((candidate) =>
        MediaRecorder.isTypeSupported(candidate)
      );
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderMimeRef.current = recorder.mimeType || mimeType || "audio/webm";
      chunksRef.current = [];
      streamRef.current = stream;
      recorderRef.current = recorder;
      tickStartRef.current = performance.now();
      setElapsedMs(0);

      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Math.round(performance.now() - tickStartRef.current));
      }, 250);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (!event.data || event.data.size === 0) {
          return;
        }
        chunksRef.current.push(event.data);
      };

      recorder.start(CHUNK_MS);
      setRecordingState("recording");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Microphone initialization failed.");
      setRecordingState("idle");
    }
  }

  async function handleStop() {
    if (!recorderRef.current) return;
    setRecordingState("stopping");
    const activeRecorder = recorderRef.current;
    await stopRecorder(activeRecorder);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      const endMs = Math.round(performance.now() - tickStartRef.current);
      const mergedBlob = new Blob(chunksRef.current, {
        type: recorderMimeRef.current || "audio/webm"
      });
      if (mergedBlob.size === 0) {
        throw new Error("No audio captured. Please check microphone permission.");
      }

      const fileName = `recording.${extensionFromMimeType(mergedBlob.type || recorderMimeRef.current)}`;
      const formData = new FormData();
      formData.set("audio", mergedBlob, fileName);
      formData.set("startMs", "0");
      formData.set("endMs", String(endMs));
      formData.set("languageHint", "");

      const chunkResponse = await fetch("/api/transcribe/chunk", {
        method: "POST",
        body: formData
      });
      if (!chunkResponse.ok) {
        const payload = (await chunkResponse.json().catch(() => null)) as
          | { error?: string; detail?: string }
          | null;
        throw new Error(
          `Audio transcription failed (${chunkResponse.status}): ${payload?.detail ?? payload?.error ?? "Unknown error"}`
        );
      }

      const chunkPayload = (await chunkResponse.json()) as {
        partialText: string;
        segment?: TranscriptSegmentInput | null;
      };
      const nextSegments = chunkPayload.segment ? [chunkPayload.segment] : [];
      setPartialText(chunkPayload.partialText ?? "");
      setSegments(nextSegments);
      onTranscriptUpdate(chunkPayload.partialText ?? "", nextSegments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to finalize transcript.");
    } finally {
      setRecordingState("idle");
    }
  }

  return (
    <section className="space-y-3 rounded border border-slate-300 p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={recordingState !== "idle"}
          onClick={handleStart}
          className="rounded bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          Start Dictation
        </button>
        <button
          type="button"
          disabled={recordingState !== "recording"}
          onClick={handleStop}
          className="rounded border border-slate-400 px-3 py-2 text-sm disabled:opacity-50"
        >
          Stop
        </button>
        <span className="text-sm text-slate-600">Language mode: auto (Chinese + English)</span>
      </div>
      <p className="text-xs text-slate-500">
        Recording: {(elapsedMs / 1000).toFixed(1)}s. Transcript is generated after you click Stop. Audio is not stored.
      </p>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <textarea
        readOnly
        value={partialText}
        className="min-h-28 w-full rounded border border-slate-300 p-3 text-sm"
        placeholder="Live transcript appears here..."
      />
    </section>
  );
}

function extensionFromMimeType(mimeType: string) {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("mpeg")) return "mp3";
  return "dat";
}

function stopRecorder(recorder: MediaRecorder) {
  return new Promise<void>((resolve) => {
    if (recorder.state === "inactive") {
      resolve();
      return;
    }
    const onStop = () => {
      recorder.removeEventListener("stop", onStop);
      resolve();
    };
    recorder.addEventListener("stop", onStop);
    recorder.stop();
  });
}

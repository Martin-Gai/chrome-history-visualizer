import { describe, expect, it } from "vitest";
import {
  appendSessionSegment,
  createTranscriptionSession,
  finalizeSession,
  getSessionSegments
} from "@/lib/transcription-store";

describe("transcription-store", () => {
  it("creates appends and finalizes a session", () => {
    const userId = "u1";
    const sessionId = createTranscriptionSession(userId);
    appendSessionSegment(sessionId, userId, {
      text: "Hello",
      startMs: 0,
      endMs: 900
    });
    appendSessionSegment(sessionId, userId, {
      text: "你好",
      startMs: 901,
      endMs: 1800
    });

    const preview = getSessionSegments(sessionId, userId);
    expect(preview?.length).toBe(2);

    const final = finalizeSession(sessionId, userId);
    expect(final?.mergedText).toBe("Hello 你好");
    expect(getSessionSegments(sessionId, userId)).toBeNull();
  });

  it("prevents cross-user access", () => {
    const sessionId = createTranscriptionSession("u1");
    const denied = appendSessionSegment(sessionId, "u2", {
      text: "blocked",
      startMs: 0,
      endMs: 100
    });
    expect(denied).toBeNull();
  });
});

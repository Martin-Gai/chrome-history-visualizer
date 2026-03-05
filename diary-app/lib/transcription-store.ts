import { randomUUID } from "crypto";

export type InMemoryTranscriptSegment = {
  text: string;
  startMs: number;
  endMs: number;
  languageHint?: string;
  confidence?: number | null;
};

type SessionData = {
  userId: string;
  createdAt: number;
  updatedAt: number;
  segments: InMemoryTranscriptSegment[];
};

const SESSION_TTL_MS = 1000 * 60 * 30;
const sessionStore = new Map<string, SessionData>();

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [id, session] of sessionStore.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessionStore.delete(id);
    }
  }
}

export function createTranscriptionSession(userId: string): string {
  cleanupExpiredSessions();
  const id = randomUUID();
  const now = Date.now();
  sessionStore.set(id, {
    userId,
    createdAt: now,
    updatedAt: now,
    segments: []
  });
  return id;
}

export function appendSessionSegment(sessionId: string, userId: string, segment: InMemoryTranscriptSegment) {
  const session = sessionStore.get(sessionId);
  if (!session || session.userId !== userId) {
    return null;
  }
  session.segments.push(segment);
  session.updatedAt = Date.now();
  return session.segments;
}

export function finalizeSession(sessionId: string, userId: string) {
  const session = sessionStore.get(sessionId);
  if (!session || session.userId !== userId) {
    return null;
  }
  sessionStore.delete(sessionId);
  const mergedText = session.segments.map((segment) => segment.text).join(" ").trim();
  return {
    mergedText,
    segments: session.segments
  };
}

export function getSessionSegments(sessionId: string, userId: string) {
  const session = sessionStore.get(sessionId);
  if (!session || session.userId !== userId) {
    return null;
  }
  return session.segments;
}

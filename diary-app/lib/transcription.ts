import OpenAI from "openai";

const sttModel = process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe";

let openaiClient: OpenAI | null = null;

function getOpenAIClient() {
  if (openaiClient) {
    return openaiClient;
  }
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY.");
  }
  openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
  return openaiClient;
}

export async function transcribeAudioChunk(params: {
  data: ArrayBuffer;
  mimeType: string;
  language?: string;
}) {
  try {
    const client = getOpenAIClient();
    const ext = extensionFromMimeType(params.mimeType);
    const file = new File([params.data], `chunk.${ext}`, {
      type: params.mimeType
    });

    const result = await client.audio.transcriptions.create({
      file,
      model: sttModel,
      language: params.language,
      response_format: "json"
    });

    const text = typeof result.text === "string" ? result.text.trim() : "";
    const language =
      typeof (result as { language?: unknown }).language === "string"
        ? ((result as { language: string }).language ?? params.language)
        : params.language;
    const durationRaw = (result as { duration?: unknown }).duration;
    const durationMs =
      typeof durationRaw === "number" && Number.isFinite(durationRaw)
        ? Math.round(durationRaw * 1000)
        : undefined;

    return {
      text,
      language,
      durationMs
    };
  } catch (error) {
    const wrapped = new Error(getTranscriptionErrorMessage(error));
    const status = getErrorNumber(error, "status");
    (wrapped as Error & { status?: number; cause?: unknown }).status = status;
    wrapped.cause = error;
    throw wrapped;
  }
}

function extensionFromMimeType(mimeType: string) {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mp4")) return "mp4";
  return "dat";
}

function getTranscriptionErrorMessage(error: unknown) {
  if (error instanceof OpenAI.APIConnectionError) {
    const cause = getCauseDetails(error.cause);
    return `OpenAI connection error: ${error.message}${cause ? ` (${cause})` : ""}`;
  }
  if (error instanceof OpenAI.RateLimitError) {
    return `OpenAI rate limit error (${error.status ?? "unknown"}): ${error.message}`;
  }
  if (error instanceof OpenAI.AuthenticationError) {
    return `OpenAI authentication error (${error.status ?? "unknown"}): ${error.message}`;
  }
  if (error instanceof OpenAI.APIError) {
    return `OpenAI API error (${error.status ?? "unknown"}): ${error.message}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown transcription error";
}

function getErrorNumber(error: unknown, key: "status") {
  if (typeof error === "object" && error !== null && key in error) {
    const value = (error as Record<string, unknown>)[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function getCauseDetails(cause: unknown) {
  if (!cause || typeof cause !== "object") {
    return "";
  }
  const details: string[] = [];
  const maybeRecord = cause as Record<string, unknown>;
  if (typeof maybeRecord.code === "string") {
    details.push(`code=${maybeRecord.code}`);
  }
  if (typeof maybeRecord.errno === "string" || typeof maybeRecord.errno === "number") {
    details.push(`errno=${String(maybeRecord.errno)}`);
  }
  if (typeof maybeRecord.message === "string" && maybeRecord.message.trim()) {
    details.push(`message=${maybeRecord.message}`);
  }
  return details.join(", ");
}

import "server-only";

import type { CompletionMessage } from "@/lib/chat-prompt";
import { REPLY_MAX_TOKENS } from "@/lib/roleplay";

const DEFAULT_MODEL = "koboldcpp";
// Vercel caps this route at 60s, so the default stays under it. A self-hosted
// deployment has no such cap and can raise it with LLM_TIMEOUT_MS.
const DEFAULT_TIMEOUT_MS = 55_000;
const REQUEST_TIMEOUT_MS = (() => {
  const parsed = Number(process.env.LLM_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_TIMEOUT_MS;
})();

// Small local models repeat the same safe fallback phrases when left alone.
// These keep replies from looping back to the setting instead of the topic.
const TOP_P = 0.9;
const FREQUENCY_PENALTY = 0.4;
const PRESENCE_PENALTY = 0.4;

// llama-server closes its port while it loads the weights, and an 8B on this
// laptop takes several seconds to open it again. Without this, sending the first
// message during that window fails instantly with ECONNREFUSED.
const CONNECT_RETRIES = 10;
const CONNECT_RETRY_DELAY_MS = 2_000;

function isConnectionRefused(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = (error as { cause?: unknown }).cause;
  if (cause instanceof AggregateError) {
    return cause.errors.some(
      (inner) => (inner as { code?: unknown } | null)?.code === "ECONNREFUSED",
    );
  }
  return (cause as { code?: unknown } | undefined)?.code === "ECONNREFUSED";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "invalid LLM_BASE_URL";
  }
}

function cleanErrorDetail(body: string): string {
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export class LlmError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "LlmError";
    this.status = status;
  }
}

export async function callChatCompletion({
  messages,
  temperature,
  stop,
  maxTokens = REPLY_MAX_TOKENS,
  onDelta,
}: {
  messages: CompletionMessage[];
  temperature: number;
  stop: string[];
  maxTokens?: number;
  /** When set, the request is streamed and each token chunk is passed here. */
  onDelta?: (delta: string) => void;
}): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new LlmError(
      "The model is not configured. Set LLM_BASE_URL on the server.",
      503,
    );
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const requestInit: RequestInit = {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
        top_p: TOP_P,
        frequency_penalty: FREQUENCY_PENALTY,
        presence_penalty: PRESENCE_PENALTY,
        stop,
        stream: Boolean(onDelta),
      }),
      signal: controller.signal,
    };

    let response: Response | undefined;
    for (let attempt = 1; attempt <= CONNECT_RETRIES; attempt += 1) {
      try {
        response = await fetch(`${baseUrl}/chat/completions`, requestInit);
        break;
      } catch (error) {
        const retryable =
          attempt < CONNECT_RETRIES &&
          !controller.signal.aborted &&
          isConnectionRefused(error);
        if (!retryable) throw error;
        await sleep(CONNECT_RETRY_DELAY_MS);
      }
    }

    if (!response) {
      throw new LlmError("Could not reach the model. Try again.", 502);
    }

    const contentType = response.headers.get("content-type") ?? "";
    const host = hostOf(baseUrl);

    if (!response.ok) {
      const rawDetail = await response.text().catch(() => "");

      console.error("LLM request failed", {
        status: response.status,
        host,
        contentType,
        detail: cleanErrorDetail(rawDetail),
      });

      if ([401, 403].includes(response.status)) {
        throw new LlmError(
          "The model rejected the API key. Check LLM_API_KEY and try again.",
          502,
        );
      }

      if (response.status === 404) {
        throw new LlmError(
          "The model endpoint was not found. Check that LLM_BASE_URL includes /v1.",
          502,
        );
      }

      if ([502, 503, 504].includes(response.status)) {
        const where = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
          ? "local model server"
          : "model server or its tunnel";
        throw new LlmError(
          `The ${where} is unreachable (${response.status}). Check that it is running, then try again.`,
          502,
        );
      }

      throw new LlmError("The model did not answer. Try again.", 502);
    }

    if (onDelta) {
      return readStreamedReply(response, onDelta);
    }

    const rawBody = await response.text();
    let data: {
      choices?: Array<{ message?: { content?: unknown } }>;
    };

    try {
      data = JSON.parse(rawBody) as typeof data;
    } catch {
      console.error("LLM returned invalid JSON", {
        status: response.status,
        host,
        contentType,
        detail: cleanErrorDetail(rawBody),
      });
      throw new LlmError(
        "The model endpoint returned an unexpected reply. Check LLM_BASE_URL and the tunnel.",
        502,
      );
    }

    const content = data.choices?.[0]?.message?.content;

    if (typeof content !== "string" || content.trim().length === 0) {
      throw new LlmError("The model returned an empty reply. Try again.", 502);
    }

    return content;
  } catch (error) {
    if (error instanceof LlmError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmError(
        "The model took too long to answer. Try again.",
        504,
      );
    }
    console.error("LLM request error", error);
    throw new LlmError("Could not reach the model. Try again.", 502);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Reads llama-server's SSE body. The server sends one JSON object per `data:`
 * line and closes with `data: [DONE]`. A partial line can arrive across chunks,
 * so the leftover stays in the buffer until the next read.
 */
async function readStreamedReply(
  response: Response,
  onDelta: (delta: string) => void,
): Promise<string> {
  if (!response.body) {
    throw new LlmError("The model returned an empty reply. Try again.", 502);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";

  const consume = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) {
      return;
    }
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") {
      return;
    }
    let data: { choices?: Array<{ delta?: { content?: unknown } }> };
    try {
      data = JSON.parse(payload) as typeof data;
    } catch {
      return;
    }
    const delta = data.choices?.[0]?.delta?.content;
    if (typeof delta === "string" && delta.length > 0) {
      text += delta;
      onDelta(delta);
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      consume(line);
    }
  }
  consume(buffer);

  if (text.trim().length === 0) {
    throw new LlmError("The model returned an empty reply. Try again.", 502);
  }

  return text;
}

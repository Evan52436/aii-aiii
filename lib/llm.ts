import "server-only";

import type { CompletionMessage } from "@/lib/chat-prompt";
import { REPLY_MAX_TOKENS } from "@/lib/roleplay";

const DEFAULT_MODEL = "koboldcpp";
const REQUEST_TIMEOUT_MS = 55_000;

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
}: {
  messages: CompletionMessage[];
  temperature: number;
  stop: string[];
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
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: REPLY_MAX_TOKENS,
        temperature,
        stop,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      console.error("LLM request failed", response.status, detail);
      throw new LlmError("The model did not answer. Try again.", 502);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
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

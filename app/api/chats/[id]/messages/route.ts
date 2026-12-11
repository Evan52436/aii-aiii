import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { firstNameOf } from "@/lib/action-narration";
import {
  buildPromptMessages,
  buildSystemPrompt,
  parseContextBudget,
} from "@/lib/chat-prompt";
import { formatMemory } from "@/lib/chat-memory";
import { chatMessageInputSchema } from "@/lib/chat-schema";
import { toFieldErrors, isUuid } from "@/lib/character-schema";
import { getChatForUser, saveExchange } from "@/lib/chats-data";
import { callChatCompletion, LlmError } from "@/lib/llm";
import {
  buildReplyDirective,
  buildStopSequences,
  cleanReply,
  REPLY_MAX_TOKENS,
} from "@/lib/roleplay";
import { getUserProfile } from "@/lib/user-profile";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the message as JSON." },
        { status: 400 },
      );
    }

    const parsed = chatMessageInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Write a message first.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    // A blank message is a deliberate nudge: the user wants the character to
    // keep going on their own. Store it empty and steer the reply with a
    // continuation directive instead of an answer.
    const content = parsed.data.content.trim();
    const isContinuation = content.length === 0;

    const profile = await getUserProfile(userId);
    const persona = chat.persona;
    // The selected persona names and describes you to the character. Use the
    // short call name first, then the first word of the full name, then the
    // account name.
    const userName =
      persona?.call_name.trim() ||
      firstNameOf(persona?.display_name ?? "") ||
      profile.displayName;
    const userPersona = persona?.persona ?? "";

    const systemPrompt = buildSystemPrompt({
      character: {
        name: chat.character.name,
        pronouns: chat.character.pronouns,
        tagline: chat.character.tagline,
        description: chat.character.description,
        persona: chat.character.persona,
        exampleDialogue: chat.character.example_dialogue,
      },
      userName,
      userPersona,
      memory: formatMemory(chat.memory),
    });

    const history = [
      ...chat.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      { role: "user" as const, content },
    ];

    const prompt = buildPromptMessages({
      systemPrompt,
      history,
      budget: parseContextBudget(process.env.CONTEXT_BUDGET),
      reserve: REPLY_MAX_TOKENS + 64,
      replyDirective: buildReplyDirective(chat.character.name, userName, {
        continuation: isContinuation,
      }),
    });

    const rawReply = await callChatCompletion({
      messages: prompt,
      temperature: profile.temperature,
      stop: buildStopSequences(userName),
    });

    const reply = cleanReply(
      rawReply,
      chat.character.name,
      chat.character.pronouns,
    );
    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty reply. Try again." },
        { status: 502 },
      );
    }

    const exchange = await saveExchange({
      chatId: id,
      userId,
      userContent: content,
      replyContent: reply,
    });

    return NextResponse.json(
      {
        user_message: exchange.userMessage,
        reply: exchange.reply,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("POST /api/chats/[id]/messages failed", error);
    return NextResponse.json(
      { error: "Could not send the message." },
      { status: 500 },
    );
  }
}

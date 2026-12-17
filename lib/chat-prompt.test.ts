import { describe, expect, it } from "vitest";

import {
  buildPromptMessages,
  collapseRepeatedAssistant,
  buildSystemPrompt,
  DEFAULT_CONTEXT_BUDGET,
  fitHistoryToBudget,
  normalizePromptHistory,
  parseContextBudget,
  type PromptCharacter,
} from "./chat-prompt";

const character: PromptCharacter = {
  name: "Mara",
  pronouns: "she/her",
  tagline: "Keeper of the map room",
  description: "She has spent thirty years cataloguing the coast.",
  persona: "Dry, patient, and fond of precise directions.",
  exampleDialogue: "{{char}}: You are late, {{user}}. The tide waits for no one.",
};

describe("buildSystemPrompt", () => {
  it("includes the rules, character sheet, example dialogue, and user persona", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "A cartographer who distrusts maps.",
    });

    expect(prompt).toContain(
      "You are Mara, in a private one-on-one roleplay with Ada.",
    );
    expect(prompt).toContain("Description:\nShe has spent thirty years");
    expect(prompt).toContain("Persona:\nDry, patient");
    expect(prompt).toContain(
      "Example dialogue (style reference only, do not continue it):\nMara: You are late, Ada. The tide waits for no one.",
    );
    expect(prompt).toContain("About Ada:\nA cartographer who distrusts maps.");
    expect(prompt).toContain(
      "Do not change location, skip time, undress, escalate, climax, or wrap up unless Ada takes it there.",
    );
  });

  it("ends with the roleplay rules so small models keep them in view", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "A cartographer who distrusts maps.",
    });

    expect(prompt.indexOf("Pace it:")).toBeGreaterThan(
      prompt.indexOf("About Ada:"),
    );
    expect(prompt.indexOf("Pace it:")).toBeGreaterThan(
      prompt.indexOf("Example dialogue"),
    );
  });

  it("skips empty optional sections", () => {
    const prompt = buildSystemPrompt({
      character: {
        ...character,
        tagline: "",
        description: "",
        exampleDialogue: "",
      },
      userName: "Ada",
      userPersona: "  ",
    });

    expect(prompt).not.toContain("Tagline:");
    expect(prompt).not.toContain("Description:");
    expect(prompt).not.toContain("Example dialogue:");
    expect(prompt).not.toContain("About Ada:");
    expect(prompt).toContain("Persona:\nDry, patient");
  });

  it("adds remembered details before the rules", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "",
      memory: "Scene: At the old library\nFacts:\n- Likes: rain",
    });

    expect(prompt).toContain("What you remember from earlier");
    expect(prompt).toContain("Scene: At the old library");
    expect(prompt.indexOf("What you remember")).toBeLessThan(
      prompt.indexOf("Pace it:"),
    );
  });

  it("skips an empty memory block", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "",
      memory: "   ",
    });

    expect(prompt).not.toContain("What you remember");
  });

  it("clips long example dialogue so the cold prompt stays cheap", () => {
    const longExample = Array.from(
      { length: 60 },
      (_, i) => `Mara: "Line ${i}, which is a full sentence of dialogue."`,
    ).join("\n");

    const prompt = buildSystemPrompt({
      character: { ...character, exampleDialogue: longExample },
      userName: "Ada",
      userPersona: "",
    });

    expect(prompt).toContain("Example dialogue");
    expect(prompt).toContain('Line 0,');
    expect(prompt).not.toContain("Line 59,");
    expect(prompt.length).toBeLessThan(longExample.length + 2_000);
  });
});

describe("fitHistoryToBudget", () => {
  const systemPrompt = "You are Mara.";
  const history = [
    { role: "assistant" as const, content: "a".repeat(400) },
    { role: "user" as const, content: "b".repeat(40) },
  ];

  it("drops the oldest messages that do not fit", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 120,
      reserve: 10,
    });

    expect(fitted).toEqual([history[1]]);
  });

  it("keeps the full history when it fits", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 300,
      reserve: 10,
    });

    expect(fitted).toEqual(history);
  });

  it("always keeps the newest message, even when it exceeds the budget", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 1,
      reserve: 200,
    });

    expect(fitted).toEqual([history[1]]);
  });

  it("falls back to the default budget for invalid input", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: Number.NaN,
    });

    expect(fitted).toEqual(history);
  });
});

describe("normalizePromptHistory", () => {
  it("drops the greeting once the user has spoken", () => {
    const normalized = normalizePromptHistory({
      systemPrompt: "You are Mara.",
      history: [
        { role: "assistant", content: "*She looks up.* You are late." },
        { role: "user", content: "The tide held me." },
      ],
    });

    expect(normalized.history).toEqual([
      { role: "user", content: "The tide held me." },
    ]);
    expect(normalized.systemPrompt).toBe("You are Mara.");
  });

  it("folds a greeting into the system prompt when nothing was said yet", () => {
    const normalized = normalizePromptHistory({
      systemPrompt: "You are Mara.",
      history: [
        { role: "assistant", content: "*She looks up.* You are late." },
      ],
    });

    expect(normalized.history).toEqual([]);
    expect(normalized.systemPrompt).toContain(
      "The chat opened with your greeting:",
    );
    expect(normalized.systemPrompt).toContain("*She looks up.* You are late.");
  });

  it("merges consecutive messages with the same role", () => {
    const normalized = normalizePromptHistory({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "First." },
        { role: "user", content: "Second." },
        { role: "assistant", content: "I heard both." },
      ],
    });

    expect(normalized.history).toEqual([
      { role: "user", content: "First.\n\nSecond." },
      { role: "assistant", content: "I heard both." },
    ]);
  });
});

describe("collapseRepeatedAssistant", () => {
  it("drops an older copy of the same stock line", () => {
    const collapsed = collapseRepeatedAssistant([
      { role: "user", content: "a" },
      {
        role: "assistant",
        content:
          '"Your tight little cunt is so wet," *he murmurs.* "It is begging for my cock."',
      },
      { role: "user", content: "b" },
      {
        role: "assistant",
        content:
          '"Your tight little cunt is still so wet," *he whispers.* "It is begging for my cock."',
      },
      { role: "user", content: "c" },
    ]);

    expect(collapsed.filter((m) => m.role === "assistant")).toHaveLength(1);
    expect(collapsed.filter((m) => m.role === "user")).toHaveLength(3);
  });

  it("keeps replies that move the scene", () => {
    const collapsed = collapseRepeatedAssistant([
      { role: "user", content: "a" },
      { role: "assistant", content: "*He kisses your neck and waits.*" },
      { role: "user", content: "b" },
      { role: "assistant", content: '"Say it again," *he murmurs against your ear.*' },
    ]);

    expect(collapsed.filter((m) => m.role === "assistant")).toHaveLength(2);
  });
});

describe("buildPromptMessages", () => {
  it("prepends the system prompt and keeps the history alternating", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "assistant", content: "*She looks up.* You are late." },
        { role: "user", content: "Where is the harbour?" },
      ],
      budget: 500,
      reserve: 10,
    });

    expect(prompt.map((message) => message.role)).toEqual([
      "system",
      "user",
    ]);
    expect(prompt[0].content).toBe("You are Mara.");
    expect(prompt[1]).toEqual({
      role: "user",
      content: "Where is the harbour?",
    });
  });

  it("starts with user when there is no greeting", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "Hello." },
        { role: "assistant", content: "Hello." },
        { role: "user", content: "Again." },
      ],
      budget: 500,
      reserve: 10,
    });

    expect(prompt.map((message) => message.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
    ]);
  });

  it("appends the reply directive to the newest user message only", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "First." },
        { role: "assistant", content: "Second." },
        { role: "user", content: "Third." },
      ],
      budget: 500,
      reserve: 10,
      replyDirective: "(OOC: Answer directly.)",
    });

    expect(prompt[1]).toEqual({ role: "user", content: "First." });
    expect(prompt.at(-1)).toEqual({
      role: "user",
      content: "Third.\n\n(OOC: Answer directly.)",
    });
  });

  it("does not add the directive when the newest message is from the assistant", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "Hello." },
        { role: "assistant", content: "Hello yourself." },
      ],
      budget: 500,
      reserve: 10,
      replyDirective: "(OOC: Answer directly.)",
    });

    expect(prompt.at(-1)).toEqual({
      role: "assistant",
      content: "Hello yourself.",
    });
  });
});

describe("parseContextBudget", () => {
  it("uses the default when the value is missing or invalid", () => {
    expect(parseContextBudget(undefined)).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("nope")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("0")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("-5")).toBe(DEFAULT_CONTEXT_BUDGET);
  });

  it("floors a valid positive number", () => {
    expect(parseContextBudget("1234.9")).toBe(1234);
  });
});

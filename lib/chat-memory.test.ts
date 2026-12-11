import { describe, expect, it } from "vitest";

import {
  EMPTY_MEMORY,
  extractMemory,
  formatMemory,
  parseMemory,
  togglePinned,
  forgetPin,
} from "@/lib/chat-memory";

describe("extractMemory", () => {
  it("keeps a stated preference", () => {
    const memory = extractMemory(
      EMPTY_MEMORY,
      "I really like vanilla coffee and quiet mornings.",
    );

    expect(memory.facts).toContain("Likes: vanilla coffee and quiet mornings");
  });

  it("keeps a favourite separately from a like", () => {
    const memory = extractMemory(
      EMPTY_MEMORY,
      "My favorite flower is the blue hydrangea.",
    );

    expect(memory.facts).toContain("Favorite flower: the blue hydrangea");
  });

  it("keeps where the user says they are", () => {
    const memory = extractMemory(EMPTY_MEMORY, "I'm at the old library.");

    expect(memory.scene).toBe("At the old library");
  });

  it("does not merge a following clause into a like", () => {
    const memory = extractMemory(
      EMPTY_MEMORY,
      "I really like vanilla coffee and I am at the old library.",
    );

    expect(memory.facts).toEqual(["Likes: vanilla coffee"]);
    expect(memory.scene).toBe("At the old library");
  });

  it("does not remember a vague like", () => {
    const memory = extractMemory(EMPTY_MEMORY, "I like that.");

    expect(memory.facts).toEqual([]);
  });

  it("does not duplicate the same fact", () => {
    const first = extractMemory(EMPTY_MEMORY, "I love rain.");
    const second = extractMemory(first, "I love rain.");

    expect(second.facts.filter((fact) => fact === "Likes: rain")).toHaveLength(
      1,
    );
  });
});

describe("formatMemory", () => {
  it("puts the scene, pins, and facts into one compact block", () => {
    const text = formatMemory({
      scene: "At the old library",
      facts: ["Likes: rain"],
      pinned: [{ id: "m1", text: "She keeps the blue letter in her coat." }],
    });

    expect(text).toContain("Scene: At the old library");
    expect(text).toContain("Pinned details:");
    expect(text).toContain("She keeps the blue letter in her coat.");
    expect(text).toContain("Facts:");
    expect(text).toContain("Likes: rain");
  });

  it("caps a long memory block", () => {
    const text = formatMemory({
      scene: "At the old library",
      facts: Array.from({ length: 8 }, (_, index) => `Fact ${index}`),
      pinned: Array.from({ length: 4 }, (_, index) => ({
        id: `m${index}`,
        text: `Pinned ${index} ${"x".repeat(200)}`,
      })),
    });

    expect(text.length).toBeLessThanOrEqual(650);
  });
});

describe("togglePinned", () => {
  it("adds and removes the same message", () => {
    const message = { id: "m1", content: "I keep the blue letter." };
    const added = togglePinned(EMPTY_MEMORY, message);

    expect(added.pinned).toBe(true);
    expect(added.memory.pinned[0]?.text).toBe("I keep the blue letter.");

    const removed = togglePinned(added.memory, message);

    expect(removed.pinned).toBe(false);
    expect(removed.memory.pinned).toEqual([]);
  });

  it("forgets a pin by message id", () => {
    const memory = {
      ...EMPTY_MEMORY,
      pinned: [{ id: "m1", text: "Keep this." }],
    };

    expect(forgetPin(memory, "m1").pinned).toEqual([]);
  });
});

describe("parseMemory", () => {
  it("falls back to an empty memory for bad data", () => {
    expect(parseMemory(null)).toEqual(EMPTY_MEMORY);
    expect(parseMemory("nope")).toEqual(EMPTY_MEMORY);
  });

  it("drops malformed pins", () => {
    const memory = parseMemory({
      scene: "  At the cafe  ",
      facts: ["Likes: tea", 4],
      pinned: [{ id: "m1", text: "Important" }, { text: "missing id" }],
    });

    expect(memory.scene).toBe("At the cafe");
    expect(memory.facts).toEqual(["Likes: tea"]);
    expect(memory.pinned).toEqual([{ id: "m1", text: "Important" }]);
  });
});

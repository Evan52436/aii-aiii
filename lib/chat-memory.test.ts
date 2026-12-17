import { describe, expect, it } from "vitest";

import {
  EMPTY_MEMORY,
  addRecentBeat,
  extractMemory,
  formatMemory,
  formatRecentBeats,
  parseMemory,
  setScene,
  summarizeBeat,
  forgetRecentBeat,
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

describe("setScene", () => {
  it("stores a clean one-line note", () => {
    const memory = setScene(
      EMPTY_MEMORY,
      "  Iroha is cuffed to the headboard, naked.  ",
    );

    expect(memory.scene).toBe("Iroha is cuffed to the headboard, naked.");
  });

  it("keeps the note at 300 characters", () => {
    const memory = setScene(EMPTY_MEMORY, "x".repeat(600));

    expect(memory.scene.length).toBeLessThanOrEqual(300);
  });

  it("puts the note into the memory block", () => {
    const memory = setScene(EMPTY_MEMORY, "The scene has ended. Iroha sleeps.");

    expect(formatMemory(memory)).toContain(
      "Scene: The scene has ended. Iroha sleeps",
    );
  });
});

describe("recent beats", () => {
  it("summarizes a user turn to its most informative line", () => {
    const beat = summarizeBeat(
      "*struggles. trying to escape, the cuffs rattling against the headboard*",
    );

    expect(beat.length).toBeLessThanOrEqual(90);
    expect(beat).toContain("cuffs rattling against the headboard");
    expect(beat).not.toContain("*");
  });

  it("skips a fragment that carries no continuity", () => {
    expect(summarizeBeat("*flushes*")).toBe("");
    expect(summarizeBeat("nghh...")).toBe("");
  });

  it("keeps only the newest three beats", () => {
    let memory = EMPTY_MEMORY;
    for (let index = 0; index < 6; index += 1) {
      memory = addRecentBeat(memory, `Beat ${index}`);
    }

    expect(memory.recent).toEqual(["Beat 3", "Beat 4", "Beat 5"]);
  });

  it("forgets the recap line when its message is deleted", () => {
    const reply = "*He leans back.* Still here. But this ledger is a mess.";
    const memory = addRecentBeat(
      addRecentBeat(EMPTY_MEMORY, "First beat"),
      summarizeBeat(reply),
    );

    const next = forgetRecentBeat(memory, reply);

    expect(next.recent).toEqual(["First beat"]);
  });

  it("reads recent beats back from stored memory", () => {
    const memory = parseMemory({
      scene: "At the cafe",
      recent: ["She sets the cup down", 7],
      facts: [],
      pinned: [],
    });

    expect(memory.recent).toEqual(["She sets the cup down"]);
  });
});

describe("formatMemory", () => {
  it("puts the scene, recent beats, pins, and facts into one compact block", () => {
    const text = formatMemory({
      scene: "At the old library",
      recent: ["She sets the letter on the desk"],
      facts: ["Likes: rain"],
      pinned: [{ id: "m1", text: "She keeps the blue letter in her coat." }],
    });

    expect(text).toContain("Scene: At the old library");
    expect(text).toContain("Recent beats");
    expect(text).toContain("She sets the letter on the desk");
    expect(text).toContain("Pinned details:");
    expect(text).toContain("She keeps the blue letter in her coat.");
    expect(text).toContain("Facts:");
    expect(text).toContain("Likes: rain");
  });

  it("keeps recent beats out of the cached system block", () => {
    const memory = {
      scene: "At the old library",
      recent: ["She sets the letter down"],
      facts: [],
      pinned: [],
    };

    expect(formatMemory(memory, { includeRecent: false })).not.toContain(
      "Recent beats:",
    );
    expect(formatRecentBeats(memory)).toContain("Recent beats");
    expect(formatRecentBeats(memory)).toContain("She sets the letter down");
  });

  it("caps a long memory block", () => {
    const text = formatMemory({
      scene: "At the old library",
      recent: Array.from({ length: 4 }, (_, index) => `Beat ${index}`),
      facts: Array.from({ length: 8 }, (_, index) => `Fact ${index}`),
      pinned: Array.from({ length: 4 }, (_, index) => ({
        id: `m${index}`,
        text: `Pinned ${index} ${"x".repeat(200)}`,
      })),
    });

    expect(text.length).toBeLessThanOrEqual(780);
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

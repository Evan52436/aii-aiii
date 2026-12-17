import { describe, expect, it } from "vitest";

import {
  buildSceneSummaryPrompt,
  cleanSceneSummary,
} from "@/lib/scene-summary-prompt";

describe("buildSceneSummaryPrompt", () => {
  it("labels the transcript with the character and the player names", () => {
    const { user } = buildSceneSummaryPrompt({
      characterName: "Sensei",
      userName: "Iroha",
      previous: "",
      messages: [
        { role: "user", content: "*cuffed to the headboard*" },
        { role: "assistant", content: "*He leans closer.*" },
      ],
    });

    expect(user).toContain("Iroha: *cuffed to the headboard*");
    expect(user).toContain("Sensei: *He leans closer.*");
    expect(user).toContain("Current note (may be out of date): (none yet)");
  });

  it("keeps only the newest turns", () => {
    const messages = Array.from({ length: 12 }, (_, index) => ({
      role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `line ${index}`,
    }));

    const { user } = buildSceneSummaryPrompt({
      characterName: "Sensei",
      userName: "Iroha",
      previous: "In bed.",
      messages,
    });

    expect(user).not.toContain("line 3");
    expect(user).toContain("line 11");
    expect(user).toContain("Current note (may be out of date): In bed.");
  });

  it("asks for the current state, not dialogue", () => {
    const { system, user } = buildSceneSummaryPrompt({
      characterName: "Sensei",
      userName: "Iroha",
      previous: "",
      messages: [],
    });

    expect(system).toContain("You never write dialogue or actions");
    expect(user).toContain("No dialogue, no quotes, no asterisks");
    expect(user).toContain("under 280 characters");
  });
});

describe("cleanSceneSummary", () => {
  it("drops a label the model adds", () => {
    expect(cleanSceneSummary("Current state: Iroha is cuffed to the bed.")).toBe(
      "Iroha is cuffed to the bed.",
    );
    expect(cleanSceneSummary("NOTE: The scene has ended.")).toBe(
      "The scene has ended.",
    );
  });

  it("drops wrapping quotes and collapses whitespace", () => {
    expect(cleanSceneSummary('"  Iroha is\n  asleep.  "')).toBe(
      "Iroha is asleep.",
    );
  });

  it("keeps the note at or under 280 characters", () => {
    const long = "word ".repeat(120).trim();

    expect(cleanSceneSummary(long).length).toBeLessThanOrEqual(280);
  });
});

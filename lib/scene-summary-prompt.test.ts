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
    expect(user).toContain("Previous note:\n(none)");
  });

  it("keeps only the newest turns", () => {
    const messages = Array.from({ length: 10 }, (_, index) => ({
      role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `line ${index}`,
    }));

    const { user } = buildSceneSummaryPrompt({
      characterName: "Sensei",
      userName: "Iroha",
      previous: "Place: the bedroom",
      messages,
    });

    expect(user).not.toContain("line 3");
    expect(user).toContain("line 9");
    expect(user).toContain("Place: the bedroom");
  });

  it("asks for fields, not a retelling", () => {
    const { system, user } = buildSceneSummaryPrompt({
      characterName: "Sensei",
      userName: "Iroha",
      previous: "",
      messages: [],
    });

    expect(system).toContain("You never write dialogue or actions");
    expect(user).toContain("Place:");
    expect(user).toContain("Position:");
    expect(user).toContain("Worn:");
    expect(user).toContain("Props:");
    expect(user).toContain("Mood:");
    expect(user).toContain("no dialogue, no quotes, no retelling");
  });
});

describe("cleanSceneSummary", () => {
  it("joins the fields into one line", () => {
    const cleaned = cleanSceneSummary(
      [
        "Place: a classroom",
        "Position: Sensei is at the desk, Iroha stands beside him",
        "Worn: a sweater and jeans",
        "Props: a locked door",
        "Mood: tense",
      ].join("\n"),
    );

    expect(cleaned).toBe(
      "Place: a classroom | Position: Sensei is at the desk, Iroha stands beside him | Worn: a sweater and jeans | Props: a locked door | Mood: tense",
    );
  });

  it("drops empty fields and stray quotes", () => {
    const cleaned = cleanSceneSummary(
      [
        "Place: a rooftop",
        'Position: "Iroha is against his chest."',
        "Worn: -",
        "Props: none",
        "Mood: calm",
      ].join("\n"),
    );

    expect(cleaned).toBe(
      "Place: a rooftop | Position: Iroha is against his chest | Mood: calm",
    );
  });

  it("falls back to a plain one-line note when there are no fields", () => {
    expect(cleanSceneSummary("Current state: Iroha is asleep.")).toBe(
      "Iroha is asleep.",
    );
  });

  it("keeps the note at or under 300 characters", () => {
    const long = `Place: ${"word ".repeat(90).trim()}`;

    expect(cleanSceneSummary(long).length).toBeLessThanOrEqual(300);
  });
});

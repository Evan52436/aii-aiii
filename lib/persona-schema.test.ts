import { describe, expect, it } from "vitest";

import { USER_PERSONA_MAX_CHARS, personaInputSchema } from "./persona-schema";

describe("personaInputSchema", () => {
  it("trims the label, name, and persona", () => {
    const parsed = personaInputSchema.parse({
      name: "  Mara  ",
      displayName: "  Ada  ",
      persona: "  A cartographer.  ",
    });

    expect(parsed).toEqual({
      name: "Mara",
      displayName: "Ada",
      persona: "A cartographer.",
    });
  });

  it("requires a label and a name", () => {
    expect(
      personaInputSchema.safeParse({ name: "  ", displayName: "Ada", persona: "" })
        .success,
    ).toBe(false);
    expect(
      personaInputSchema.safeParse({ name: "Mara", displayName: " ", persona: "" })
        .success,
    ).toBe(false);
  });

  it("allows an empty persona", () => {
    const result = personaInputSchema.safeParse({
      name: "Mara",
      displayName: "Ada",
      persona: "",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a persona longer than the cap", () => {
    const result = personaInputSchema.safeParse({
      name: "Mara",
      displayName: "Ada",
      persona: "x".repeat(USER_PERSONA_MAX_CHARS + 1),
    });

    expect(result.success).toBe(false);
  });
});

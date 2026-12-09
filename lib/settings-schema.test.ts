import { describe, expect, it } from "vitest";

import { USER_PERSONA_MAX_CHARS, userSettingsInputSchema } from "./settings-schema";

describe("userSettingsInputSchema", () => {
  it("trims the name and persona", () => {
    const parsed = userSettingsInputSchema.parse({
      displayName: "  Ada  ",
      persona: "  A cartographer.  ",
    });

    expect(parsed).toEqual({
      displayName: "Ada",
      persona: "A cartographer.",
    });
  });

  it("requires a name", () => {
    const result = userSettingsInputSchema.safeParse({
      displayName: "   ",
      persona: "",
    });

    expect(result.success).toBe(false);
  });

  it("allows an empty persona", () => {
    const result = userSettingsInputSchema.safeParse({
      displayName: "Ada",
      persona: "",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a persona longer than the cap", () => {
    const result = userSettingsInputSchema.safeParse({
      displayName: "Ada",
      persona: "x".repeat(USER_PERSONA_MAX_CHARS + 1),
    });

    expect(result.success).toBe(false);
  });
});

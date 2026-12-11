import { describe, expect, it } from "vitest";

import { chatMessageInputSchema } from "@/lib/chat-schema";

describe("chatMessageInputSchema", () => {
  it("accepts a blank message so the user can nudge a continuation", () => {
    expect(chatMessageInputSchema.safeParse({ content: "" }).success).toBe(true);
    expect(chatMessageInputSchema.safeParse({ content: "   " }).success).toBe(
      true,
    );
  });

  it("still accepts normal text and rejects an oversized message", () => {
    expect(chatMessageInputSchema.safeParse({ content: "hi" }).success).toBe(
      true,
    );
    expect(
      chatMessageInputSchema.safeParse({ content: "x".repeat(4001) }).success,
    ).toBe(false);
  });
});

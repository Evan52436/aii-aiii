import { describe, expect, it } from "vitest";

import { parseRichText } from "./rich-text";

describe("parseRichText", () => {
  it("turns asterisk-wrapped actions into italic tokens", () => {
    expect(parseRichText("*runs around*")).toEqual([
      { kind: "italic", value: "runs around" },
    ]);
  });

  it("keeps the text around an action", () => {
    expect(parseRichText("She smiles. *She looks away.* Then she laughs.")).toEqual([
      { kind: "text", value: "She smiles. " },
      { kind: "italic", value: "She looks away." },
      { kind: "text", value: " Then she laughs." },
    ]);
  });

  it("supports several actions in one message", () => {
    expect(parseRichText("*waves* hello *grins*")).toEqual([
      { kind: "italic", value: "waves" },
      { kind: "text", value: " hello " },
      { kind: "italic", value: "grins" },
    ]);
  });

  it("allows actions to span a line break", () => {
    expect(parseRichText("*she sighs,\nthen looks up*")).toEqual([
      { kind: "italic", value: "she sighs,\nthen looks up" },
    ]);
  });

  it("turns double asterisks into bold tokens", () => {
    expect(parseRichText("**No.**")).toEqual([
      { kind: "bold", value: "No." },
    ]);
  });

  it("leaves unmatched or spaced asterisks alone", () => {
    expect(parseRichText("2 * 3 * 4")).toEqual([
      { kind: "text", value: "2 * 3 * 4" },
    ]);
    expect(parseRichText("*not closed")).toEqual([
      { kind: "text", value: "*not closed" },
    ]);
  });
});

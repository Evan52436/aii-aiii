import { describe, expect, it } from "vitest";

import { thirdPersonActions } from "./action-narration";

describe("thirdPersonActions", () => {
  it("turns a first-person action into third person", () => {
    expect(thirdPersonActions("*I can't wait to do it*", "Mara")).toBe(
      "*Mara can't wait to do it*",
    );
  });

  it("handles contractions and missing apostrophes", () => {
    expect(thirdPersonActions("*I'm nervous*", "Mara")).toBe(
      "*Mara is nervous*",
    );
    expect(thirdPersonActions("*I've been waiting*", "Mara")).toBe(
      "*Mara has been waiting*",
    );
    expect(thirdPersonActions("*I cant wait*", "Mara")).toBe(
      "*Mara cant wait*",
    );
  });

  it("conjugates present-tense verbs", () => {
    expect(thirdPersonActions("*I smile and take your hand*", "Mara")).toBe(
      "*Mara smiles and takes your hand*",
    );
    expect(thirdPersonActions("*I just want to hold you*", "Mara")).toBe(
      "*Mara just wants to hold you*",
    );
    expect(thirdPersonActions("*I don't know*", "Mara")).toBe(
      "*Mara doesn't know*",
    );
  });

  it("leaves past tense alone", () => {
    expect(thirdPersonActions("*I took your hand*", "Mara")).toBe(
      "*Mara took your hand*",
    );
    expect(thirdPersonActions("*I smiled*", "Mara")).toBe("*Mara smiled*");
  });

  it("gives the possessive pronoun a noun when needed", () => {
    expect(thirdPersonActions("*I take your hand in mine*", "Mara")).toBe(
      "*Mara takes your hand in Mara's hand*",
    );
  });

  it("replaces possessives and objects", () => {
    expect(thirdPersonActions("*I look at my hands*", "Mara")).toBe(
      "*Mara looks at Mara's hands*",
    );
    expect(thirdPersonActions("*you pull me close*", "Mara")).toBe(
      "*you pull Mara close*",
    );
  });

  it("only touches text inside italics", () => {
    expect(
      thirdPersonActions(
        'I stay quiet. "I just want to stay." *I look away*',
        "Mara",
      ),
    ).toBe('I stay quiet. "I just want to stay." *Mara looks away*');
  });

  it("handles several actions and leaves bold alone", () => {
    expect(thirdPersonActions("*I nod* and *I smile*", "Mara")).toBe(
      "*Mara nods* and *Mara smiles*",
    );
    expect(thirdPersonActions("**I smile**", "Mara")).toBe("**I smile**");
  });

  it("uses the character name for any capitalized action", () => {
    expect(thirdPersonActions("*I am here*", "James")).toBe(
      "*James is here*",
    );
  });
});

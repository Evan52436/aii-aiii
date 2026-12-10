import { describe, expect, it } from "vitest";

import { thirdPersonActions } from "./action-narration";

const she = { name: "Mara", pronouns: "she/her" as const };
const they = { name: "Mara", pronouns: "they/them" as const };

describe("thirdPersonActions", () => {
  it("turns a first-person action into the character's pronouns", () => {
    expect(thirdPersonActions("*I can't wait to do it*", she)).toBe(
      "*she can't wait to do it*",
    );
  });

  it("handles contractions and missing apostrophes", () => {
    expect(thirdPersonActions("*I'm nervous*", she)).toBe("*she is nervous*");
    expect(thirdPersonActions("*I've been waiting*", she)).toBe(
      "*she has been waiting*",
    );
    expect(thirdPersonActions("*I cant wait*", she)).toBe("*she cant wait*");
  });

  it("conjugates present-tense verbs", () => {
    expect(thirdPersonActions("*I smile and take your hand*", she)).toBe(
      "*she smiles and takes your hand*",
    );
    expect(thirdPersonActions("*I just want to hold you*", she)).toBe(
      "*she just wants to hold you*",
    );
    expect(thirdPersonActions("*I don't know*", she)).toBe(
      "*she doesn't know*",
    );
  });

  it("uses plural agreement for they/them", () => {
    expect(thirdPersonActions("*I smile and take your hand*", they)).toBe(
      "*they smile and take your hand*",
    );
    expect(thirdPersonActions("*I am here*", they)).toBe("*they are here*");
    expect(thirdPersonActions("*I have been waiting*", they)).toBe(
      "*they have been waiting*",
    );
  });

  it("leaves past tense alone", () => {
    expect(thirdPersonActions("*I took your hand*", she)).toBe(
      "*she took your hand*",
    );
    expect(thirdPersonActions("*I smiled*", she)).toBe("*she smiled*");
  });

  it("uses the possessive pronoun", () => {
    expect(thirdPersonActions("*I take your hand in mine*", she)).toBe(
      "*she takes your hand in hers*",
    );
  });

  it("replaces possessives and objects", () => {
    expect(thirdPersonActions("*I look at my hands*", she)).toBe(
      "*she looks at her hands*",
    );
    expect(thirdPersonActions("*you pull me close*", she)).toBe(
      "*you pull her close*",
    );
  });

  it("only touches text inside italics", () => {
    expect(
      thirdPersonActions(
        'I stay quiet. "I just want to stay." *I look away*',
        she,
      ),
    ).toBe('I stay quiet. "I just want to stay." *she looks away*');
  });

  it("handles several actions and leaves bold alone", () => {
    expect(thirdPersonActions("*I nod* and *I smile*", she)).toBe(
      "*she nods* and *she smiles*",
    );
    expect(thirdPersonActions("**I smile**", she)).toBe("**I smile**");
  });

  it("uses pronouns for the character's name in subject and possessive positions", () => {
    expect(
      thirdPersonActions("*Iroha Natsume takes your hand*", {
        name: "Iroha Natsume",
        pronouns: "she/her",
      }),
    ).toBe("*she takes your hand*");
    expect(
      thirdPersonActions("*Iroha Natsume's hand finds yours*", {
        name: "Iroha Natsume",
        pronouns: "she/her",
      }),
    ).toBe("*her hand finds yours*");
    expect(
      thirdPersonActions(
        "*Iroha pulls you close, burying Iroha's face against your chest as Iroha sighs*",
        { name: "Iroha Natsume", pronouns: "she/her" },
      ),
    ).toBe(
      "*she pulls you close, burying her face against your chest as she sighs*",
    );
  });

  it("keeps the first name in object position", () => {
    expect(
      thirdPersonActions("*you pull Iroha close*", {
        name: "Iroha Natsume",
        pronouns: "she/her",
      }),
    ).toBe("*you pull Iroha close*");
  });

  it("falls back to the first name when no pronouns are set", () => {
    expect(thirdPersonActions("*I am here*", "James")).toBe("*James is here*");
  });
});

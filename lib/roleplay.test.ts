import { describe, expect, it } from "vitest";

import {
  buildReplyDirective,
  buildStopSequences,
  cleanReply,
  ROLEPLAY_RULES,
  trimToCompleteSentence,
} from "./roleplay";

describe("trimToCompleteSentence", () => {
  it("returns complete text unchanged", () => {
    expect(trimToCompleteSentence("She waves.")).toBe("She waves.");
  });

  it("removes a fragment cut off mid-sentence", () => {
    expect(trimToCompleteSentence("She waves. She turns to lea")).toBe(
      "She waves.",
    );
  });

  it("keeps a finished trailing italics action", () => {
    expect(trimToCompleteSentence("She waves. *She smiles.*")).toBe(
      "She waves. *She smiles.*",
    );
  });

  it("removes an unfinished trailing italics action", () => {
    expect(trimToCompleteSentence("She waves. *She smi")).toBe("She waves.");
  });

  it("handles an ellipsis cut before the next sentence", () => {
    expect(trimToCompleteSentence("I don't know… maybe we shou")).toBe(
      "I don't know…",
    );
    expect(trimToCompleteSentence("I don't know... maybe we shou")).toBe(
      "I don't know...",
    );
  });

  it("keeps a closing quote after the sentence end", () => {
    expect(
      trimToCompleteSentence('She said, "Hello." Then she lef'),
    ).toBe('She said, "Hello."');
  });

  it("returns text with no sentence punctuation unchanged", () => {
    expect(trimToCompleteSentence("just a fragment")).toBe("just a fragment");
  });

  it("returns an empty string unchanged", () => {
    expect(trimToCompleteSentence("")).toBe("");
  });

  it("does not treat a decimal point as a sentence end", () => {
    expect(trimToCompleteSentence("It costs 3.5 apples")).toBe(
      "It costs 3.5 apples",
    );
    expect(trimToCompleteSentence("It costs 3.5 dollars. Then")).toBe(
      "It costs 3.5 dollars.",
    );
  });

  it("handles multiple complete sentences", () => {
    expect(trimToCompleteSentence("First. Second! Third?")).toBe(
      "First. Second! Third?",
    );
  });

  it("keeps trailing whitespace when the text is already complete", () => {
    expect(trimToCompleteSentence("Hello.   ")).toBe("Hello.   ");
  });
});

describe("cleanReply", () => {
  it("removes a leading character label", () => {
    expect(cleanReply("Mara: *She smiles.*", "Mara")).toBe("*She smiles.*");
  });

  it("removes an echoed stop token", () => {
    expect(cleanReply("*She smiles.* <|im_end|>", "Mara")).toBe(
      "*She smiles.*",
    );
  });

  it("removes an echoed OOC directive before the reply", () => {
    expect(
      cleanReply(
        "(OOC: Write Mara's next reply now. Respond in one sentence.)\n\n*She smiles.*",
        "Mara",
      ),
    ).toBe("*She smiles.*");
  });

  it("removes a paraphrased planning note before the reply", () => {
    expect(
      cleanReply(
        "(Mara's next reply will be in character as Mara, answering Ada.) *She smiles.*",
        "Mara",
      ),
    ).toBe("*She smiles.*");
  });

  it("removes a planning note after the reply", () => {
    expect(
      cleanReply(
        "*She smiles.* (I will respond in character next.)",
        "Mara",
      ),
    ).toBe("*She smiles.*");
  });

  it("leaves an unlabelled reply unchanged", () => {
    expect(cleanReply("*She smiles.*", "Mara")).toBe("*She smiles.*");
  });

  it("drops a sentence the token cap cut in half", () => {
    expect(cleanReply('*She turns away.* "I cannot do this', "Mara")).toBe(
      "*She turns away.*",
    );
  });

  it("closes an italic the cut left open", () => {
    expect(cleanReply("*She turns away.", "Mara")).toBe("*She turns away.*");
  });

  it("closes a quote the cut left open", () => {
    expect(cleanReply('"I need a moment.', "Mara")).toBe('"I need a moment."');
  });

  it("narrates action names with the character's pronouns", () => {
    expect(
      cleanReply("*I take your hand in mine*", "Iroha Natsume", "she/her"),
    ).toBe("*she takes your hand in hers*");
    expect(
      cleanReply("*Iroha Natsume takes your hand*", "Iroha Natsume", "she/her"),
    ).toBe("*she takes your hand*");
  });
});

describe("buildStopSequences", () => {
  it("stops at the user name, the generic user label, and the chat token", () => {
    expect(buildStopSequences("Ada")).toEqual([
      "\nAda:",
      "\nUser:",
      "<|im_end|>",
    ]);
  });
});

describe("ROLEPLAY_RULES", () => {
  it("tells the model to answer the current line instead of dodging", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Answer the moment:");
    expect(rules).toContain(
      "If Ada asks a direct question, answer it in your first spoken sentence.",
    );
    expect(rules).toContain("Guardedness changes the tone");
    expect(rules).toContain("do not sanitize it");
  });

  it("uses the first name and the character's pronouns in actions", () => {
    const rules = ROLEPLAY_RULES("Iroha Natsume", "Ada", "she/her");

    expect(rules).toContain(
      "You are Iroha, in a private one-on-one roleplay chat with Ada.",
    );
    expect(rules).toContain("Use she/her pronouns by default");
    expect(rules).not.toContain("You are Iroha Natsume,");
  });

  it("paces intimate scenes one beat at a time", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Pace it:");
    expect(rules).toContain("Advance one small beat per reply");
    expect(rules).toContain("Never decide the intimacy is over.");
    expect(rules).toContain(
      "Do not narrate a climax, orgasm, or aftercare unless Ada explicitly moves the scene there.",
    );
  });
});

describe("buildReplyDirective", () => {
  it("asks for a direct answer", () => {
    const directive = buildReplyDirective("Mara", "Ada");

    expect(directive).toContain("Write Mara's next reply now.");
    expect(directive).toContain("Answer what Ada said or did directly.");
    expect(directive).toContain("Advance the scene by one small beat only");
    expect(directive).toContain("at most two sentences and 40 words");
    expect(directive).toContain("Do not dodge");
  });

  it("turns a blank message into a continuation, not an answer", () => {
    const directive = buildReplyDirective("Mara", "Ada", {
      continuation: true,
    });

    expect(directive).toContain("Ada stayed silent");
    expect(directive).toContain("Continue the scene from your own last message");
    expect(directive).toContain("Do not repeat your previous words or actions");
    expect(directive).not.toContain("Answer what Ada said or did directly");
  });
});

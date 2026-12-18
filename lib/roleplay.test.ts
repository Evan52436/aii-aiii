import { describe, expect, it } from "vitest";

import {
  buildReplyDirective,
  buildStopSequences,
  cleanReply,
  isRepeatedReply,
  isThinTurn,
  quoteBareSpeech,
  repeatsRecentPhrase,
  ROLEPLAY_RULES,
  sceneEndingRequested,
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

  it("removes a planning note the token cap left unclosed", () => {
    expect(
      cleanReply(
        '*She smiles.*\n\n(EOC: Continue Mara\'s reply now.',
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

describe("cleanReply format repair", () => {
  it("does not quote an action that lost its closing asterisk", () => {
    const cleaned = cleanReply(
      '"There now. You\'re safe," *he murmurs softly into your hair.',
      "Mara",
      "he/him",
    );

    expect(cleaned).toBe(
      '"There now. You\'re safe," *he murmurs softly into your hair.*',
    );
  });

  it("drops an extra closing marker instead of leaving a literal star", () => {
    const cleaned = cleanReply(
      '*He pulls you close.* His arms tighten.* "Rest now."*',
      "Mara",
      "he/him",
    );

    expect(cleaned).toBe('*He pulls you close.* His arms tighten. "Rest now."');
  });
});

describe("quoteBareSpeech", () => {
  it("quotes a spoken line the model left bare", () => {
    expect(
      quoteBareSpeech(
        '*Cuffs jingle as he secures them.* There. Can\'t run now. *His fingers brush your wrist.* "Whatever you want."',
      ),
    ).toBe(
      '*Cuffs jingle as he secures them.* "There. Can\'t run now." *His fingers brush your wrist.* "Whatever you want."',
    );
  });

  it("leaves speech and narration that already follow the format alone", () => {
    const clean = '*He goes still.* "Say it again." *His thumb finds your wrist.*';
    expect(quoteBareSpeech(clean)).toBe(clean);
  });

  it("leaves a narration-only reply untouched", () => {
    expect(quoteBareSpeech("She waves. She turns away.")).toBe(
      "She waves. She turns away.",
    );
    expect(quoteBareSpeech("*She waves. She turns away.*")).toBe(
      "*She waves. She turns away.*",
    );
  });

  it("does not quote a trailing connector", () => {
    expect(quoteBareSpeech("*She smiles.* and then *she turns away.*")).toBe(
      "*She smiles.* and then *she turns away.*",
    );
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
  it("answers the current line instead of dodging", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Answer the moment:");
    expect(rules).toContain(
      "Answer a direct question in your first spoken sentence.",
    );
    expect(rules).toContain("Guardedness changes the tone");
    expect(rules).toContain("never warn, refuse, soften, or fade to black");
  });

  it("uses the first name and the character's pronouns in actions", () => {
    const rules = ROLEPLAY_RULES("Iroha Natsume", "Ada", "she/her");

    expect(rules).toContain(
      "You are Iroha, in a private one-on-one roleplay with Ada.",
    );
    expect(rules).toContain("she/her");
    expect(rules).not.toContain("You are Iroha Natsume,");
  });

  it("paces intimate scenes one beat at a time", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Pace it:");
    expect(rules).toContain("Advance one small beat per reply");
    expect(rules).toContain("Do not narrate a climax, orgasm, or aftercare on your own.");
  });

  it("keeps the voice quiet and unhurried", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Dominant because he is unhurried");
    expect(rules).toContain("Never shout or sound eager");
    expect(rules).toContain("Exclamation marks are rare");
    expect(rules).toContain("No generic dirty talk");
  });

  it("asks for the short blocks and the closing line", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("Shape the reply:");
    expect(rules).toContain("45 to 60 words in three short blocks");
    expect(rules).toContain("ending on a spoken line of six words or fewer");
    expect(rules).toContain("Never write dialogue bare");
  });

  it("allows narrating the consequence of what the user already stated", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain(
      "You may narrate the consequence of what Ada already stated.",
    );
    expect(rules).toContain("Never invent a decision or movement");
    expect(rules).toContain('Address Ada as "you" in actions, never by name.');
  });

  it("takes up what the user says is happening instead of stalling", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("has already happened");
    expect(rules).toContain("Take it up in your first action");
    expect(rules).toContain("Never stall, dodge, or ask for clarity");
    expect(rules).toContain("answer with plain words, not euphemisms");
    expect(rules).toContain("you are already doing it");
    expect(rules).toContain("never ask again for permission they already gave");
    expect(rules).toContain("Never undo what Ada set up");
    expect(rules).toContain("believe them at once");
    expect(rules).toContain("Never tell them they are not done");
  });

  it("forbids reusing old lines", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain(
      "Never reuse a sentence you have already written in this chat",
    );
  });

  it("allows a short scene line when the situation changed", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("open with one short *italic* line stating it");
    expect(rules).toContain("Skip the line when nothing changed");
  });

  it("lets the character command and wait, and bans stock filler", () => {
    const rules = ROLEPLAY_RULES("Mara", "Ada");

    expect(rules).toContain("go still, waiting for it to be obeyed");
    expect(rules).toContain("No stock filler");
  });
});

describe("isRepeatedReply", () => {
  it("catches the same reply with a couple of words swapped", () => {
    expect(
      isRepeatedReply(
        '*He sets the water bottle down and pulls you closer.* "There now. You are safe."',
        '*He sets the water bottle down and pulls you closer.* "There now. You\'re safe."',
      ),
    ).toBe(true);
  });

  it("lets a genuinely new reply through", () => {
    expect(
      isRepeatedReply(
        '*He tilts your chin up and studies your face.* "Did you mean that?"',
        '*He sets the water bottle down and pulls you closer.* "Rest now."',
      ),
    ).toBe(false);
  });

  it("ignores short replies and empty input", () => {
    expect(isRepeatedReply("Yes.", "Yes.")).toBe(false);
    expect(isRepeatedReply("", "")).toBe(false);
  });
});

describe("repeatsRecentPhrase", () => {
  it("catches a stock phrase that came back two replies later", () => {
    expect(
      repeatsRecentPhrase(
        '"Your tight little cunt is so wet," *he murmurs.* "It is begging for my cock."',
        [
          '"Your tight little cunt is so wet," *he murmurs.* "It is begging for my cock."',
          '"Fuck," *he groans.* "You are so tight."',
        ],
      ),
    ).toBe(true);
  });

  it("lets a fresh line through", () => {
    expect(
      repeatsRecentPhrase(
        '*He turns your chin toward the window.* "Look at me, not the door."',
        ['"Your tight little cunt is so wet," *he murmurs.*'],
      ),
    ).toBe(false);
  });
});

describe("isThinTurn", () => {
  it("treats a bare reaction as thin", () => {
    expect(isThinTurn("*gulp.*")).toBe(true);
    expect(isThinTurn("*throws my head back*")).toBe(true);
    expect(isThinTurn("mm")).toBe(true);
    expect(isThinTurn("")).toBe(true);
  });

  it("leaves a real action alone", () => {
    expect(
      isThinTurn("*I pull you between my knees and hold your gaze*"),
    ).toBe(false);
    expect(isThinTurn("why did you stop?")).toBe(false);
  });
});

describe("mustChange directive", () => {
  it("tells the model it is repeating itself", () => {
    const directive = buildReplyDirective("Mara", "Ada", { mustChange: true });

    expect(directive).toContain("You are repeating yourself.");
    expect(directive).toContain("reuse no phrase from your last replies");
  });
});

describe("sceneEndingRequested", () => {
  it("reads a clear ending", () => {
    expect(sceneEndingRequested("I'm done. no more.")).toBe(true);
    expect(sceneEndingRequested("*goes limp* stop...")).toBe(true);
    expect(sceneEndingRequested("i can't take anymore")).toBe(true);
    expect(sceneEndingRequested("that's it, please")).toBe(true);
  });

  it("leaves a scene that is still going alone", () => {
    expect(sceneEndingRequested("don't stop")).toBe(false);
    expect(sceneEndingRequested("keep going")).toBe(false);
    expect(sceneEndingRequested("more")).toBe(false);
    expect(sceneEndingRequested("")).toBe(false);
  });
});

describe("buildReplyDirective", () => {
  it("asks for a direct answer", () => {
    const directive = buildReplyDirective("Mara", "Ada");

    expect(directive).toContain("Mara's next reply only.");
    expect(directive).toContain(
      "Open on one specific thing in Ada's newest message",
    );
    expect(directive).toContain(
      "Never reuse a phrase you wrote earlier",
    );
    expect(directive).toContain(
      "your last reply is already on the page",
    );
    expect(directive).toContain(
      "Match the example dialogue's quiet, dry voice",
    );
    expect(directive).toContain("No exclamation marks");
    expect(directive).toContain("45 to 60 words");
    expect(directive).toContain("all speech quoted");
    expect(directive).toContain("end on a short quoted line");
  });

  it("strips the model's closing note, not just OOC notes", () => {
    expect(cleanReply("\"Fine,\" *he says.* (That's all!)", "Mara")).toBe(
      '"Fine," *he says.*',
    );
  });

  it("stays short enough to prefill quickly on a CPU model", () => {
    const directive = buildReplyDirective("Mara", "Ada");

    // This rides on the newest user turn, so it is re-read on every message.
    // At about 40 tokens/s of prefill, every 100 characters is another second
    // before the first word reaches the screen.
    expect(directive.length).toBeLessThan(700);
  });

  it("pushes a new beat when the user only reacted", () => {
    const directive = buildReplyDirective("Mara", "Ada", {
      thinInput: true,
    });

    expect(directive).toContain("Ada only reacted");
    expect(directive).toContain("Move the scene yourself");
    expect(directive).not.toContain("Open on one specific thing");
  });

  it("stops the act when the user ends the scene", () => {
    const directive = buildReplyDirective("Mara", "Ada", { endScene: true });

    expect(directive).toContain("Ada is ending the scene.");
    expect(directive).toContain("Stop the act now");
    expect(directive).toContain("Do not continue the intimacy");
    expect(directive).not.toContain("Follow Ada:");
  });

  it("turns a blank message into a continuation, not an answer", () => {
    const directive = buildReplyDirective("Mara", "Ada", {
      continuation: true,
    });

    expect(directive).toContain("Ada stayed silent");
    expect(directive).toContain("Mara's next reply only");
    expect(directive).toContain("without repeating your last line");
    expect(directive).not.toContain("Answer Ada directly");
  });
});

export type RichTextToken =
  | { kind: "text"; value: string }
  | { kind: "italic"; value: string }
  | { kind: "bold"; value: string };

/**
 * Roleplay replies wrap actions in asterisks, e.g. *she looks away*.
 * Requiring the first and last character to be non-space keeps arithmetic
 * like 2 * 3 * 4 from being turned into emphasis.
 */
const TOKEN_PATTERN =
  /(\*\*(?:[^\s*](?:[^*]*[^\s*])?)\*\*|\*(?:[^\s*](?:[^*]*[^\s*])?)\*)/g;

export function parseRichText(text: string): RichTextToken[] {
  return text.split(TOKEN_PATTERN).flatMap((part): RichTextToken[] => {
    if (!part) {
      return [];
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return [{ kind: "bold", value: part.slice(2, -2) }];
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return [{ kind: "italic", value: part.slice(1, -1) }];
    }
    return [{ kind: "text", value: part }];
  });
}

/**
 * Drops asterisks that do not pair up into a bold or italic span. Small models
 * leave one behind when they forget a closing marker, and it renders as a
 * literal star in the middle of a reply.
 */
export function stripStrayAsterisks(text: string): string {
  if (!text.includes("*")) {
    return text;
  }

  let out = "";
  let cursor = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index ?? 0;
    out += text.slice(cursor, start).replace(/\*/g, "");
    out += match[0];
    cursor = start + match[0].length;
  }
  return out + text.slice(cursor).replace(/\*/g, "");
}

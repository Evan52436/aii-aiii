import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeNextPath(value: string | undefined | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  try {
    // Browsers treat backslashes as slashes in URLs, so "/\evil.com" would
    // otherwise become an external redirect. Resolve against a fixed origin
    // and reject anything that escapes it.
    const url = new URL(value, "http://greenroom.local");
    if (url.origin !== "http://greenroom.local") {
      return "/";
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

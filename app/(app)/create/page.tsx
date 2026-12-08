import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = {
  title: "Create a character",
};

export default function CreateCharacterPage() {
  return (
    <ComingSoon
      title="The character editor opens next."
      description="This is where you will write a persona, set a greeting, and give a character a face."
      note="Persona, greeting, example dialogue, tags, and Character Card import are not wired up yet. The shell, theme, password gate, and database schema are in place."
    />
  );
}

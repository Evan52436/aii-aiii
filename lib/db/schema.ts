import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import type { ChatMemory } from "@/lib/chat-memory";

export const characterVisibility = pgEnum("character_visibility", [
  "private",
  "public",
]);

export const messageRole = pgEnum("message_role", ["user", "assistant"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const characters = pgTable("characters", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  name: text("name").notNull(),
  // Pronoun set used for italic action narration: she/her, he/him, they/them.
  pronouns: text("pronouns").notNull().default("they/them"),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  persona: text("persona").notNull().default(""),
  greeting: text("greeting").notNull().default(""),
  exampleDialogue: text("example_dialogue").notNull().default(""),
  avatarUrl: text("avatar_url"),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  visibility: characterVisibility("visibility").notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const chats = pgTable(
  "chats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    characterId: uuid("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    // Which of your personas this scene uses. Null falls back to the account
    // default persona.
    personaId: uuid("persona_id").references(() => personas.id, {
      onDelete: "set null",
    }),
    // Small, durable facts worth keeping across the whole scene. Kept compact on
    // purpose: it replaces old history instead of growing the prompt.
    memory: jsonb("memory").$type<ChatMemory>().notNull().default(
      sql`'{"scene":"","recent":[],"facts":[],"pinned":[]}'::jsonb`,
    ),
    title: text("title").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("chats_user_updated_idx").on(table.userId, table.updatedAt),
    index("chats_character_idx").on(table.characterId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    role: messageRole("role").notNull(),
    content: text("content").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => messages.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("messages_chat_created_idx").on(table.chatId, table.createdAt),
    index("messages_parent_idx").on(table.parentId),
  ],
);

export const personas = pgTable(
  "personas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    // Label shown in the persona picker, so several identities can coexist.
    name: text("name").notNull(),
    // The name the character actually uses when it addresses you.
    displayName: text("display_name").notNull().default(""),
    // Short name or nickname used in dialogue. Empty falls back to the first
    // word of display_name.
    callName: text("call_name").notNull().default(""),
    persona: text("persona").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("personas_user_idx").on(table.userId)],
);

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id").primaryKey(),
  defaultPersonaId: uuid("default_persona_id").references(() => personas.id, {
    onDelete: "set null",
  }),
  temperature: real("temperature").notNull().default(0.9),
  maxTokens: integer("max_tokens").notNull().default(512),
});

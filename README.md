# Greenroom

A character chat app with a neutral, editorial shell. You write characters, give
them a persona, and talk to them. The model runs on hardware you control and is
reached through an OpenAI-compatible endpoint.

This repository is being built in milestones. **Milestone 2 is complete:**
characters can be created, edited, duplicated, searched, filtered, and deleted.
Chat, profile login, swipes, import/export, and rate limiting arrive later.

## What works right now

- Next.js App Router, TypeScript strict mode, Tailwind CSS
- Neutral black-and-white UI with a working light mode, persisted in
  `localStorage`
- Desktop icon rail and mobile bottom tab bar: Home, Create, My Characters
- `/` Discover: public characters plus the current user's characters
- `/characters` My Characters: only the current user's characters
- `/create` character form with shared client/API validation
- `/characters/[id]` detail page with avatar, tagline, description, tags, and a
  disabled Chat button for the next milestone
- `/characters/[id]/edit` edit form, reusing the create form
- Duplicate character, delete with a custom confirmation modal, search by name,
  and tag filtering
- Live persona token estimate (`chars / 4`), greeting length warning, and field
  hints/placeholders
- Toast notifications, skeleton loaders, and empty states with calls to action
- Password gate with a signed, httpOnly session cookie verified in middleware
- Postgres schema and migrations for `users`, `characters`, `chats`,
  `messages`, and `user_settings`
- Roleplay helpers and Vitest tests for response trimming

## Requirements

- Node.js 20 or newer
- A Postgres database (Neon is the intended host)
- An OpenAI-compatible local model server, such as OpenVINO or KoboldCpp

## Local development

```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL, APP_PASSWORD, and optionally DEV_USER_ID in .env.local
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The first request redirects to `/login`. Enter the
value you put in `APP_PASSWORD`.

Run the migrations whenever the schema changes. Both migrations are committed
under `drizzle/`:

- `0000_cuddly_killer_shrike.sql` — characters, chats, messages, settings
- `0001_happy_lockheed.sql` — users

Run `npm run db:generate` only after changing `lib/db/schema.ts`.

### Bun

Bun works for local development too:

```bash
bun install
bun run db:migrate
bun run dev -- --port 4173
```

## Tests

```bash
npm run test
```

Vitest covers `trimToCompleteSentence` in `lib/roleplay.test.ts`, including
complete text, mid-sentence cuts, italics, ellipses, quotes, empty input, and
decimal numbers.

## Deployment to Vercel

1. Push the repository to GitHub.
2. Create a Neon project and copy both connection strings.
3. Run the migration against Neon's **direct** URL:
   ```bash
   DATABASE_URL="postgresql://...no-pooler.../neondb?sslmode=require" npm run db:migrate
   ```
4. Import the repo at https://vercel.com/new. The Next.js preset is detected
   automatically.
5. Add the environment variables below in **Project → Settings → Environment
   Variables**. Use the Neon **pooled** URL for `DATABASE_URL`.
6. Deploy.
7. Add your domain under **Settings → Domains**.

Environment variable changes require a new deployment.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Use the **pooled** Neon URL on Vercel |
| `APP_PASSWORD` | Unlocks the app and signs the session cookie |
| `DEV_USER_ID` | Optional UUID for the M2 local user. Defaults to a fixed UUID |
| `LLM_BASE_URL` | OpenAI-compatible base URL including `/v1` |
| `LLM_API_KEY` | The local server's API key |
| `LLM_MODEL` | Model name sent to `/chat/completions` |
| `CONTEXT_BUDGET` | Prompt token budget, default `6000` |

The LLM variables are not used by the current character pages yet. They are
ready for the chat milestone.

### Local model through a tunnel

Vercel cannot reach `localhost` or a private LAN address. Expose the local
OpenAI-compatible server through Cloudflare Tunnel or Tailscale Funnel:

```bash
cloudflared tunnel --url http://127.0.0.1:YOUR_PORT
```

Or with a named tunnel, point the ingress service at
`http://127.0.0.1:YOUR_PORT`. Then set:

```env
LLM_BASE_URL=https://ai.example.com/v1
LLM_API_KEY=your-api-key
LLM_MODEL=your-model-name
```

Keep the `/v1` suffix. The API key is sent as a Bearer token by the server-side
route handler. Vercel must use HTTPS for the public tunnel URL.

## Auth and user identity

There is no account system. The login is still the single shared password from
milestone 1. The data layer is prepared for profile-only login in milestone 3.

Every server page and route handler calls `getCurrentUserId()` in `lib/auth.ts`.
For now it returns `DEV_USER_ID` or a fixed fallback UUID and ensures a matching
row exists in `users`.

The contract is enforced everywhere:

- **My reads:** `WHERE user_id = :userId`
- **Owned writes:** `WHERE id = :id AND user_id = :userId`, returning 404 when
  no row matches
- **Public reads:** `WHERE visibility = 'public' OR user_id = :userId`
- A user id is **never** accepted from the request body, query string, headers,
  or form.

In milestone 3, only `getCurrentUserId()` and the login page need to change.

## Character API

| Route | Method | Enforcement |
| --- | --- | --- |
| `/api/characters` | `GET` | Calls `getCurrentUserId()`. Returns `public OR mine`; `?mine=1` returns mine only. Optional `?q=` name search and `?tag=` filter. |
| `/api/characters` | `POST` | Calls `getCurrentUserId()`. Inserts with that id; body `user_id` is stripped by validation. |
| `/api/characters/[id]` | `GET` | Calls `getCurrentUserId()`. Returns `public OR mine`; 404 for private characters owned by someone else. |
| `/api/characters/[id]` | `PUT` | Calls `getCurrentUserId()`. Updates only `WHERE id = :id AND user_id = :userId`; 404 if no row. |
| `/api/characters/[id]` | `DELETE` | Calls `getCurrentUserId()`. Deletes only `WHERE id = :id AND user_id = :userId`; 404 if no row. |

Validation is shared by the form and API through
`lib/character-schema.ts`. Invalid input returns:

```json
{ "error": "Some fields need attention.", "fields": { "name": "Name is required." } }
```

with HTTP `400`.

## Database notes

- `users` was added in milestone 2. `getCurrentUserId()` inserts the row with
  `ON CONFLICT DO NOTHING`.
- `characters` carries the persona, greeting, example dialogue, tags, avatar
  URL, visibility, and timestamps.
- `messages.parent_id` points at another message, and `is_active` marks the
  currently selected swipe. Both are in place for regenerate support.
- `messages` also carries `user_id`. The column list in the original brief does
  not show it, but the "user_id on all tables" rule wins.
- Per-chat generation settings are not stored yet. `user_settings` holds the
  user defaults; the per-chat drawer arrives in milestone 4.
- The migrations use `gen_random_uuid()`, available on Postgres 13 and newer,
  including Neon.

## Design notes

- **Palette:** neutral only. Page `neutral-950`, cards/sidebar/inputs
  `neutral-900`, borders `neutral-800`, muted text `neutral-400`, text
  `neutral-100`. The neutral palette is mapped to CSS variables so light mode
  inverts cleanly without changing component classes.
- **Shape:** `rounded-2xl` for cards and panels, `rounded-xl` for controls,
  rounded-full avatars and tags.
- **Motion:** hover and focus transitions only, plus loading skeletons. No
  entrance animations. `prefers-reduced-motion` is respected.
- **No decoration:** no gradients, shadows, blur, glass, glow, or color accents.
- **Type:** Fraunces for names and page titles, DM Sans for UI text. Both are
  self-hosted through Fontsource.
- **Icons:** Lucide glyphs chosen for literal meaning.
- **Mobile:** three-item bottom tab bar, 44px+ tap targets, safe-area padding,
  no horizontal scroll at 360px.

## Project layout

```text
app/
  (app)/                authenticated shell
    page.tsx            Discover
    characters/         My Characters, detail, edit
    create/             character form
    chats/              placeholder for milestone 3
    settings/           placeholder for milestone 4
  api/
    auth/               login and logout
    characters/         character CRUD
  login/                password gate
  globals.css           theme tokens and base styles
components/
  character-*.tsx       card, browser, form, actions
  ui/                   Button, Input, Textarea, Card, Modal, Toast, Skeleton,
                        Tag, Avatar
  nav.tsx               desktop rail and mobile tab bar
lib/
  auth.ts               getCurrentUserId and user-row guarantee
  session-token.ts      edge-safe cookie signing and verification
  session.ts            server-side session helpers
  character-schema.ts   shared Zod validation
  characters.ts         DTO mapping and pure helpers
  characters-data.ts    server-only character queries
  roleplay.ts           prompt rules, stop sequences, token estimate, trimmer
  db/schema.ts          Drizzle schema
  db/index.ts           Postgres client
drizzle/                committed SQL migrations and journal
middleware.ts           redirects unauthenticated requests
```

## Manual test checklist

1. Visit `/` in a private window. You land on `/login?next=%2F`.
2. Enter the wrong password; the form stays put and shows an alert. Enter the
   correct `APP_PASSWORD`; you land on `/`.
3. Create a character with only a name and persona. It appears in `/characters`
   and in `/` if public.
4. Submit an invalid name, missing persona, bad avatar URL, or nine tags. Field
   errors appear and the typed values remain.
5. Edit the character, save, and confirm the detail page reflects the changes.
6. Duplicate the character. The copy is created and opens on its detail page.
7. Delete a character. The custom modal appears; cancel leaves it in place and
   confirm removes it.
8. Search by name and filter by tag. Clear the filters.
9. Open `/characters/[id]` for a private character owned by another user; it
   returns 404. Public characters are readable.
10. Check `/characters` shows only your characters, while `/` shows public plus
    yours.
11. Resize to 360px. The bottom tab bar has three items, tap targets are at
    least 44px, and there is no horizontal scroll.
12. Tab through the shell and the form. Focus is visible and neutral.
13. Toggle the theme. The neutral palette inverts and the choice persists.
14. Run `npm run test`, `npx tsc --noEmit`, and `npm run build`.
15. Run `grep -ri "gradient" app components` and confirm it returns nothing.

## Not in this milestone

- Chat, streaming, prompt assembly, truncation, and stop sequence wiring
- Password-profile login and the users/profile flow
- Regenerate, swipes, continue, stop, and the history sidebar
- Settings drawer, `/api/health`, and chat rate limiting
- Character Card import/export and avatar file upload
- Seed data, Playwright smoke test, and the full deploy checklist

Each of these is called out in a placeholder page or in the README rather than
faked.

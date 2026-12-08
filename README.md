# Greenroom

A character chat app with a warm, editorial shell. You write characters, give
them a persona, and talk to them. The model runs on hardware you control and is
reached through an OpenAI-compatible endpoint.

This repository is being built in milestones. **Milestone 1 is complete:** the
app scaffold, theme, layout shell, Drizzle schema and migration, and the
password gate. Character CRUD, chat streaming, swipes, and the rest arrive in
later milestones.

## What works right now

- Next.js App Router, TypeScript strict mode, Tailwind CSS
- Warm dark theme by default with a working light mode, persisted in
  `localStorage`
- Desktop icon rail and mobile bottom tab bar
- Placeholder pages for Home, Create, Characters, Chats, and Settings, each with
  a real destination and an honest empty state
- Password gate with a signed, httpOnly session cookie verified in middleware
- Postgres schema for `characters`, `chats`, `messages`, and `user_settings`,
  with the required indexes and a committed drizzle-kit migration
- Responsive layout, visible focus states, skip link, `prefers-reduced-motion`
  support, and live error messages on the login form

## Requirements

- Node.js 20 or newer
- A Postgres database (Neon is the intended host)
- KoboldCpp for the model, once chat is wired up

## Local development

```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL and APP_PASSWORD in .env.local
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The first request redirects to `/login`. Enter the
value you put in `APP_PASSWORD`.

The migration is already committed under `drizzle/`. Run `npm run db:generate`
only after you change `lib/db/schema.ts`.

### Postgres with Neon

1. Create a project at https://neon.tech.
2. Copy the pooled connection string. It looks like
   `postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`.
3. Put it in `DATABASE_URL`.
4. Run `npm run db:migrate` from your machine. This creates the enums, tables,
   foreign keys, and indexes.

### Deploying to Vercel

1. Push the repository to GitHub and import it at https://vercel.com/new.
2. Add every variable from `.env.example` in the Vercel project settings.
   Use the **pooled** Neon URL. Set `APP_PASSWORD` to a long random value.
3. Deploy with the default build command (`next build`).
4. Run `DATABASE_URL="<production Neon URL>" npm run db:migrate` from your
   machine before the first visit.

Vercel's servers cannot reach `localhost`, so `LLM_BASE_URL` in production must
be the public tunnel URL described below.

### KoboldCpp through a tunnel

Start KoboldCpp locally with an API key:

```bash
koboldcpp --model /path/to/model.gguf --port 5001 --apikey "long-random-key"
```

Expose it with Cloudflare Tunnel:

```bash
cloudflared tunnel --url http://localhost:5001
```

Or with Tailscale Funnel:

```bash
tailscale funnel 5001
```

Then set:

```env
LLM_BASE_URL=https://your-tunnel-host.example/v1
LLM_API_KEY=long-random-key
LLM_MODEL=your-model-name
```

Keep the `/v1` suffix. The API key is sent as a Bearer token by the server-side
route handler. The tunnel URL from an ephemeral Cloudflare tunnel changes when
the tunnel restarts, so update the Vercel variable when that happens.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string, pooled for Vercel |
| `APP_PASSWORD` | Unlocks the app and signs the session cookie |
| `LLM_BASE_URL` | KoboldCpp base URL including `/v1` |
| `LLM_API_KEY` | KoboldCpp `--apikey` value |
| `LLM_MODEL` | Model name sent to `/chat/completions` |
| `CONTEXT_BUDGET` | Prompt token budget, default `6000` |

## Auth model

There is no user table yet. The app is a single-user deployment with one shared
password:

- `POST /api/auth/login` validates the password with Zod, compares SHA-256
  digests using `timingSafeEqual`, and sets `greenroom_session`.
- The cookie is signed with HMAC-SHA256 and checked in `middleware.ts`. It is
  `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- The signing key is derived from `APP_PASSWORD`. There is no separate
  `AUTH_SECRET`. Changing the password invalidates every existing session, which
  is the intended behavior.
- Every table carries `user_id`, and `lib/user.ts` holds the constant local user
  id. Replacing that constant with a real session lookup is the path to
  multi-user support.

## Database notes

- `messages.parent_id` points at another message, and `is_active` marks the
  currently selected swipe. Both are in place for regenerate support.
- `messages` also carries `user_id`. The column list in the brief does not show
  it, but the "user_id on all tables" rule wins, and it makes row-level
  ownership checks straightforward later.
- Per-chat generation settings (temperature, top_p, max_tokens) are not stored
  yet. `user_settings` holds the user defaults; the per-chat drawer will add
  either columns to `chats` or a separate table in milestone 5.
- The migration uses `gen_random_uuid()`, which is available on Postgres 13 and
  newer, including Neon.

## Design notes

Dial: **ENERGY 2 / RHYTHM 2 / MOTION 1**.

- **Palette:** near-black ink surfaces with one warm amber accent. Amber reads
  as a stage light in a greenroom, and the name gives the product its frame.
  Light mode uses warm paper rather than pure white.
- **Type:** Fraunces for names, page titles, and the wordmark, because the
  product is about characters and voices. DM Sans handles UI text for legibility
  at small sizes. Both are self-hosted through Fontsource, so the build does not
  need network access to Google Fonts.
- **Shape:** `rounded-2xl` for cards and panels, `rounded-xl` for controls. The
  radius variation keeps controls distinct from surfaces.
- **Motion:** hover and focus transitions only. No entrance animations, which
  matches the MOTION 1 dial.
- **Glow:** one soft radial behind the login screen, used as the stage light
  motif. It is the only glow in the UI.
- **Icons:** Lucide is required by the stack. Each glyph is chosen for its literal
  meaning (home, plus, people, messages, settings, sun/moon, sign out).
- **Placeholders:** the name "Greenroom" and the lowercase `g` mark are
  typographic placeholders. Replace `components/brand.tsx` and `app/icon.svg`
  when the final identity exists.

The layout is deliberately not a marketing page. Home is the first empty state
of Discover, and it becomes the character grid in milestone 2.

## Project layout

```text
app/
  (app)/                authenticated shell and pages
  api/auth/             login and logout route handlers
  login/                password gate
  globals.css           theme tokens and base styles
components/             shell, brand, theme toggle, buttons, states
lib/
  auth.ts               cookie signing and verification
  session.ts            server-side session helpers
  db/schema.ts          Drizzle schema
  db/index.ts           Postgres client
  prompt.ts             (milestone 3)
drizzle/                generated SQL migration and journal
middleware.ts           redirects unauthenticated requests
```

## Manual test checklist

1. Visit `/` in a private window. You land on `/login?next=%2F`.
2. Submit an empty or wrong password. The form stays put and shows an alert.
3. Enter the `APP_PASSWORD` value. You land on `/` and the session cookie is
   httpOnly.
4. Toggle the theme in the rail or mobile header. Reload. The choice persists.
   Check text contrast in both modes.
5. Click every nav item. Each one has a real page with content, and the active
   item is marked with `aria-current="page"`.
6. Resize to 360px wide. No horizontal scroll, the tab bar stays usable, and tap
   targets are at least 44px.
7. Tab through the login form and the shell. Focus is always visible. The skip
   link appears on first Tab.
8. Sign out. You return to `/login`, and `/settings` redirects back to the gate.
9. Run `npm run db:migrate` against a fresh database and confirm four tables and
   the indexes from `drizzle/0000_*.sql` exist.

## Not in this milestone

- Character CRUD, Discover, form, and Character Card import/export
- Chat, streaming, prompt assembly, truncation, and Vitest tests
- Regenerate, swipes, continue, stop, and the history sidebar
- Settings drawer, `/api/health`, and chat rate limiting
- Seed data, Playwright smoke test, and the full deploy checklist

Each of these is called out in a placeholder page or in this README rather than
faked.

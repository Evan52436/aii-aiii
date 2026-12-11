# Greenroom - Milestone 3 handoff

Generated from the working tree. Chat core: chat list, fullscreen mobile chat, message persistence, prompt assembly, direct-answer prompt guard, stop sequences, non-streaming replies, *italic* roleplay rendering, and tests. Multiple personas with a default, a per-chat picker, and a short call name, plus third-person action narration using per-character pronouns. Profile login, streaming, regenerate/swipes, import/export, and rate limiting remain out of scope.

## File tree

- `.env.example`
- `colab/greenroom-gpu.ipynb`
- `README.md`
- `app/(app)/characters/[id]/page.tsx`
- `app/(app)/chats/page.tsx`
- `app/(app)/chats/[id]/page.tsx`
- `app/(app)/chats/loading.tsx`
- `app/(app)/chats/[id]/loading.tsx`
- `app/(app)/layout.tsx`
- `app/layout.tsx`
- `app/(app)/settings/page.tsx`
- `app/api/chats/route.ts`
- `app/api/chats/[id]/route.ts`
- `app/api/chats/[id]/messages/route.ts`
- `app/api/personas/route.ts`
- `app/api/personas/[id]/route.ts`
- `app/api/personas/[id]/default/route.ts`
- `components/app-chrome.tsx`
- `components/character-form.tsx`
- `components/chat-persona-button.tsx`
- `components/chat-view.tsx`
- `components/persona-manager.tsx`
- `components/nav.tsx`
- `components/start-chat-button.tsx`
- `components/ui/avatar.tsx`
- `lib/action-narration.ts`
- `lib/action-narration.test.ts`
- `lib/auth.ts`
- `lib/character-schema.ts`
- `lib/characters.ts`
- `lib/chat-prompt.ts`
- `lib/chat-prompt.test.ts`
- `lib/chat-schema.ts`
- `lib/chats.ts`
- `lib/chats-data.ts`
- `lib/persona-schema.ts`
- `lib/persona-schema.test.ts`
- `lib/personas.ts`
- `lib/personas-data.ts`
- `lib/llm.ts`
- `lib/rich-text.ts`
- `lib/rich-text.test.ts`
- `lib/roleplay.ts`
- `lib/roleplay.test.ts`
- `lib/user-profile.ts`
- `lib/db/schema.ts`
- `drizzle/0002_famous_forge.sql`
- `drizzle/0003_character_pronouns.sql`
- `drizzle/0004_persona_call_name.sql`
- `scripts/overnight.sh`
- `scripts/point-model.sh`
- `vitest.config.mts`

Migration `drizzle/0002_famous_forge.sql` adds the `personas` table, `chats.persona_id`, and `user_settings.default_persona_id`, backfills one persona per user from the old name/persona columns, assigns it to every existing chat, then drops those columns. Migration `drizzle/0003_character_pronouns.sql` adds `characters.pronouns` and infers a starting pronoun set from existing character text. Migration `drizzle/0004_persona_call_name.sql` adds `personas.call_name` and backfills the first word of each display name. `chats`, `messages`, and `user_settings` came from `0000_cuddly_killer_shrike.sql`; `users` is in `0001_happy_lockheed.sql`.

## Full files

### `.env.example`

````text
# path: .env.example
# Postgres connection string. Neon: copy the pooled connection string.
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# The single password that unlocks this deployment. Also signs the session cookie.
# Use a long random value in production.
APP_PASSWORD=change-me

# Local user id. Must be a UUID. Chat uses this user until profile login lands
# in a later milestone. The matching users row is created on first use.
DEV_USER_ID=00000000-0000-4000-8000-000000000001

# Required for chat. Local KoboldCpp, or the public tunnel URL when deployed.
# Keep the /v1 suffix.
LLM_BASE_URL=http://localhost:5001/v1
LLM_API_KEY=
LLM_MODEL=koboldcpp
# Prompt token budget shared by the system prompt and recent history. Keep it
# below the model server's `-c` value; longer prompts are rejected, not trimmed.
#
# On Vercel the chat route dies at 60s, and an 8B CPU model prefills at about
# 33 tokens/s, so the budget plus the reply must prefill inside that window.
# Self-hosted deployments have no such cap: raise this (2500 to 3500) together
# with LLM_TIMEOUT_MS.
CONTEXT_BUDGET=1200

# How long to wait for the model before giving up. Defaults to 55000 ms, which
# fits inside Vercel's 60s function limit. Self-hosted: 240000 is fine.
LLM_TIMEOUT_MS=
````

### `README.md`

````text
<!-- path: README.md -->
# Greenroom

A character chat app with a neutral, editorial shell. You write characters, give
them a persona, and talk to them. The model runs on hardware you control and is
reached through an OpenAI-compatible endpoint.

This repository is being built in milestones. **Milestone 3 is complete:**
characters can be created and managed, and you can start a chat, send messages,
and keep the conversation history. Profile login, swipes, import/export, and
rate limiting arrive later.

## What works right now

- Next.js App Router, TypeScript strict mode, Tailwind CSS
- Neutral black-and-white UI with a working light mode, persisted in
  `localStorage`
- Desktop icon rail and mobile bottom tab bar: Home, Chats, Create, My
  Characters, Settings
- `/` Discover: public characters plus the current user's characters
- `/characters` My Characters: only the current user's characters
- `/create` character form with shared client/API validation
- `/characters/[id]` detail page with avatar, tagline, description, tags, and a
  Chat button that starts a conversation
- `/characters/[id]/edit` edit form, reusing the create form
- Per-character pronouns (she/her, he/him, they/them) used for italic action
  narration, so actions read as *she smiles* instead of *I smile*
- Duplicate character, delete with a custom confirmation modal, search by name,
  and tag filtering
- Live persona token estimate (`chars / 4`), greeting length warning, and field
  hints/placeholders
- `/settings` for multiple personas: each one has a picker label, the full name
  the character knows, a short call name or nickname it says in dialogue, and
  what it knows about you, who you are, and how you met. The persona joins the
  cached system prompt, so it costs nothing on later replies
- Per-chat persona picker on `/chats/[id]`: the character in that scene reads the
  selected persona, so the same character can know you under different names
  and histories. A chat without one falls back to the default persona
- `/chats` conversation list with the latest reply and updated date
- `/chats/[id]` fullscreen chat screen with saved history, greeting, optimistic
  send, a typing indicator while the model answers, and *italic* rendering for
  roleplay actions
- Server-side prompt assembly with roleplay rules, character sheet, example
  dialogue, user persona, and a token budget that drops the oldest messages
- Stop sequences, reply cleanup, and non-streaming OpenAI-compatible chat calls
- Toast notifications, skeleton loaders, and empty states with calls to action
- Password gate with a signed, httpOnly session cookie verified in middleware
- Postgres schema and migrations for `users`, `characters`, `chats`,
  `messages`, `personas`, and `user_settings`
- Roleplay and prompt helpers with Vitest coverage for trimming, reply cleanup,
  prompt assembly, and history fitting

## Requirements

- Node.js 20 or newer
- Bun 1.2 or newer (the package manager and script runner)
- A Postgres database (Neon is the intended host)
- An OpenAI-compatible local model server, such as llama.cpp or KoboldCpp

## Local development

```bash
bun install
cp .env.example .env.local
# Fill DATABASE_URL, APP_PASSWORD, LLM_BASE_URL, and optionally DEV_USER_ID
bun run db:migrate
bun run dev
```

Open http://localhost:3000. The first request redirects to `/login`. Enter the
value you put in `APP_PASSWORD`.

Run the migrations whenever the schema changes. All migrations are committed
under `drizzle/`:

- `0000_cuddly_killer_shrike.sql` — characters, chats, messages, settings
- `0001_happy_lockheed.sql` — users
- `0002_famous_forge.sql` — personas, chat persona, default persona
- `0003_character_pronouns.sql` — per-character pronouns for action narration
- `0004_persona_call_name.sql` — short call name for persona dialogue

Run `bun run db:generate` only after changing `lib/db/schema.ts`.

Bun manages packages and runs the scripts, but Next.js itself still runs on
Node. That is deliberate: Next is not officially supported on Bun as the
runtime. Do not use `bun --bun run ...` for the build or the server.

## Tests

```bash
bun run test
```

Vitest covers `lib/roleplay.test.ts` (sentence trimming, reply cleanup, echoed
stop tokens) and `lib/chat-prompt.test.ts` (system prompt sections,
placeholders, history fitting, newest-message retention, and budget parsing).

## Deployment to Vercel

1. Push the repository to GitHub.
2. Create a Neon project and copy both connection strings.
3. Run the migration against Neon's **direct** URL:
   ```bash
   DATABASE_URL="postgresql://...no-pooler.../neondb?sslmode=require" bun run db:migrate
   ```
   Verify the same database and schema with
   `select to_regclass('public.users'), to_regclass('public.chats');`. The Neon
   SQL editor has its own branch selector, so make sure it points at the branch
   used by Vercel's `DATABASE_URL`.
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
| `DEV_USER_ID` | Optional UUID for the local user. Defaults to a fixed UUID |
| `LLM_BASE_URL` | OpenAI-compatible base URL including `/v1` |
| `LLM_API_KEY` | The local server's API key |
| `LLM_MODEL` | Model name sent to `/chat/completions` |
| `CONTEXT_BUDGET` | Prompt token budget, default `1200`. Must stay below the model server's `-c` and small enough to prefill inside the request timeout |
| `LLM_TIMEOUT_MS` | Model request timeout, default `55000`. Raise it when self-hosting |

The LLM variables are required for chat. If `LLM_BASE_URL` is missing, the chat
screen still loads but sending a message returns a clear configuration error.
Because Vercel cannot reach your machine's `localhost`, production chat needs a
public tunnel or a hosted OpenAI-compatible endpoint.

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

### Self-hosting instead of Vercel

The app is a normal Next.js server. With Neon holding the database, a small box
is enough: the production server sits around 210 MB RSS and needs no local
database.

```bash
bun install --frozen-lockfile
bun run build
PORT=3000 bun run start
```

Put nginx or Caddy in front for TLS. The important difference from Vercel is
that **there is no 60-second function cap**, so you can give the model room:

```env
LLM_BASE_URL=http://127.0.0.1:5001/v1   # no tunnel when it is on the same box
CONTEXT_BUDGET=2500
LLM_TIMEOUT_MS=240000
```

If the app runs on one machine and the model server on another on the same LAN,
point `LLM_BASE_URL` at the LAN address and skip the tunnel entirely. Keep the
server's `-c` above the budget plus the reply length either way.

The model server binds to `127.0.0.1` by default, which only accepts connections
from its own machine. When the app lives elsewhere, start it with
`--host 0.0.0.0` and allow the port through the firewall, then use
`LLM_BASE_URL=http://<laptop-lan-ip>:5001/v1`. Keep the API key set; exposing the
port is still protected by it.

### How much history the model sees

Nothing is deleted. Every message stays in the database and in the UI. The
budget only decides how many of the newest messages are sent to the model, so a
long chat keeps scrolling fine but the model stops seeing its oldest turns.


### If chat returns 502

A `502` with an HTML body comes from Cloudflare, not from the Next.js app. Test
the tunnel from another network:

```bash
curl -i https://your-tunnel.example.com/v1/models
```

If that also returns `502`, the tunnel or the local model server is down. Check
in this order:

1. `curl -i http://127.0.0.1:YOUR_PORT/v1/models` on the laptop. If this fails,
   the model server is not running or not listening on that port. A `401` here
   means the server is up but requires an API key. The app retries an
   `ECONNREFUSED` connection for about 20 s, which covers a model that is still
   loading, so a failure here means it is really down.
2. `cloudflared tunnel info YOUR_TUNNEL` or the Zero Trust dashboard. The
   connector must be healthy.
3. The ingress service must use `http://`, not `https://`, unless you actually
   put a TLS proxy in front of the model.
4. If cloudflared runs in Docker, `127.0.0.1` inside the container is the
   container itself, not the laptop. Either run cloudflared with
   `--network host` and use `http://127.0.0.1:YOUR_PORT`, or keep bridge
   networking, bind the model to `0.0.0.0`, and use
   `http://172.17.0.1:YOUR_PORT`. The error
   `dial tcp 172.17.0.1:YOUR_PORT: connect: connection refused` means the
   bridge gateway cannot reach the model.
5. A quick tunnel (`cloudflared tunnel --url ...`) gets a new URL every restart.
   Update `LLM_BASE_URL` in Vercel and redeploy when it changes.
6. If the model returns `401`, set `LLM_API_KEY` in Vercel to the same key the
   model server was started with, then redeploy. If it returns `404`, check that
   `LLM_BASE_URL` ends with `/v1`.

After the tunnel works, open `/chats/[id]` and send the message again.

## Model performance on CPU

Tested on an Intel i7-13620H with 16 GB of soldered LPDDR5 and no dedicated GPU.

**Use the upstream llama.cpp CPU build, not the OpenVINO build.** The OpenVINO
backend dequantizes Q4 weights into bf16 at load time. A 2.31 GiB 4B model took
7.2 GiB of anonymous memory and decoded at 4.3 to 5 tokens/s. The same model on
the upstream CPU build keeps the weights quantized, needs 2.6 GiB, and decodes
at 15.5 tokens/s. An 8B Q4 fits in about 5 GiB on the upstream build and would
not fit at all once expanded.

Launch shape on the laptop:

```bash
llama-server \
  -m "/path/to/model.gguf" \
  --host 127.0.0.1 \
  --port 5001 \
  --api-key "YOUR_KEY" \
  -c 4096 \
  -t 8 \
  -fa on \
  -np 1 \
  -nr \
  --cache-reuse 256 \
  --no-webui
```

- `-c` must be at least `CONTEXT_BUDGET` plus `REPLY_MAX_TOKENS`. A prompt longer
  than the server context returns HTTP 400; llama-server does not truncate it.
  `4096` fits a 1500-token budget and a 70-token reply; each extra 4096 of
  context costs about 1 GiB of KV cache on an 8B.
- `-nr` disables weight repacking. Repacking copies the quantized weights into a
  faster layout, which is 3.2 GiB of anonymous memory for an 8B Q4. That pushed
  the server to 8.7 GiB, the kernel evicted the mmap'd weights, and decode fell
  from ~7 to ~2.5 tokens/s. Without it the server sits at about 5.4 GiB.
- `-fa on` works on this build and is slightly faster than off at 2k context.
- `--cache-reuse 256` matters more than any sampler. The app drops the oldest
  messages when the history reaches `CONTEXT_BUDGET`, so the prompt starts with
  a different message every turn and a plain prefix cache misses. This flag
  reuses the shared suffix by shifting the KV cache. Measured on the same turn:
  re-prefilled tokens `428 → 131`, wall time `21.7 → 15.0 s`.
- `-t 8` suits the 6 P-cores plus 4 E-cores. 6 to 16 threads stayed within 5% on
  a 4B model, so thread count is not a big lever here.
- Measured decode speed on the upstream build: 4B Q4 `15.5` tokens/s, 7B Q6
  `7.7` tokens/s, 8B Q4 about `9` to `11` tokens/s at full clock.
- **Check the power profile before blaming the model.** On this laptop `tuned`
  was set to `laptop-battery-powersave`, which reported `platform_profile:
  low-power`, `no_turbo: 1`, and pinned every core at 1.0 GHz under load. That
  cut decode from ~7 to ~2.5 tokens/s and made prefill 2x slower. Run
  `sudo tuned-adm profile throughput-performance` (or `balanced`) while
  generating, and confirm with `cat /sys/firmware/acpi/platform_profile`.
- Generation is memory-bandwidth bound. Every token streams the whole weight
  file, so an 8B Q4 (4.92 GB) at 9 tokens/s is about 44 GB/s. This DDR5 memory
  measured about 60 GB/s, so there is no spare bandwidth being wasted.
- Prompt processing is the hard limit on an 8B. It runs at about `40` to `50`
  tokens/s, and the chat route has a 55 s LLM timeout inside a 60 s Vercel
  function. That caps the entire prompt near 1,800 tokens before the reply even
  starts. A 2,000-token prompt measured 62 s of prefill and was killed
  mid-request. This is why `CONTEXT_BUDGET` defaults to `1200`, and why example
  dialogue is clipped to about 600 characters.
- Prefill is only paid once per prompt prefix. llama-server keeps the KV cache
  between turns and even after a client timeout, so a warm chat only processes
  the new messages. The slow case is the first message after a server restart,
  or switching to a chat with a different history.
- Raising the timeout is not a way out on Vercel: `maxDuration` is 60 s on the
  current plan. A 4B model prefills at about 70 tokens/s and roughly halves the
  cold-start cost if you need longer history.
- Reply length drives latency more than anything else. At 9 tokens/s, 100 tokens
  is about 11 seconds of generation, and an 8B on this CPU will not go below
  that. `REPLY_MAX_TOKENS` in `lib/roleplay.ts` is `70` and acts as a safety net,
  but the real length control is the hidden directive on the newest user message:
  it asks for **at most two sentences and 40 words**, and the model stops on its
  own at 35 to 65 tokens. Measured replies landed at 6 to 10 seconds, all ending
  on a complete sentence. If the model does hit the cap, `cleanReply` trims to
  the last complete sentence and closes any dangling `*italic*` or `"quote"`
  rather than leaving a fragment. Raising the length means editing both the
  directive and the cap.
- The model is abliterated, so there is no separate moderation pass adding
  latency. Scene drift is an instruction-following limit.

## Running the model on a Colab GPU

A Google AI Pro plan includes 200 Colab compute units a month and access to the
premium accelerators. `colab/greenroom-gpu.ipynb` downloads the prebuilt CUDA
build of llama.cpp and the same Q4_K_M weights and starts the server on the GPU.

**Read the rules before pointing the app at it.** Colab's FAQ lists *"file
hosting, media serving, or other web service offerings not related to
interactive compute with Colab"* as disallowed on **all** managed runtimes. A
paid balance only removes the separate free-tier list (SSH and remote desktops,
bypassing the notebook UI, chess, distributed workers); it does **not** waive
the web-service rule. Serving the model to the app through a tunnel is a web
service offered outside interactive notebook compute, so it is not sanctioned
and the runtime can be terminated. Use the notebook to measure speed by calling
`ask()` from a cell.

For a real endpoint, use a rented GPU pod (RunPod, Vast), Colab Enterprise or a
GCP Marketplace VM, or the local CPU server.

### Interactive test (allowed)

1. Upload `colab/greenroom-gpu.ipynb` in Colab, or open it from GitHub if the
   repo is public.
2. **Runtime → Change runtime type → L4 GPU** (T4 if L4 is unavailable).
3. Run the cells in order. The last one starts the server, waits for it, and
   times one reply.
4. Call `ask("...")` in a new cell to try other lines.

### Pointing the app at a real endpoint

`scripts/point-model.sh` rewrites `LLM_BASE_URL` and restarts the app. It works
for a rented pod, a LAN host, or the local server:

```bash
scripts/point-model.sh https://your-pod-host/v1
scripts/point-model.sh local
```

Pick hardware by compute-unit cost, not by raw speed:

| GPU | Units/hour | Hours from 200 units | 8B Q4 replies |
| --- | ---: | ---: | --- |
| T4 16 GB | ~1.2 | ~168 | ~30-40 tok/s |
| L4 24 GB | ~1.9 | ~103 | ~40-60 tok/s |
| A100 40 GB | ~5.4 | ~37 | ~150 tok/s |

An L4 is the best fit for an 8B. A 100-token reply is about 2 seconds on an A100,
so the bottleneck becomes the network round trip.

Three limits matter even for interactive testing:

- **Google AI Pro has no background execution.** The runtime is deleted when you
  close the tab or stop interacting.
- **Units burn while the VM is assigned**, idle or not. A 200-unit balance is
  roughly 103 hours of an L4.
- **Free-tier or exhausted-balance accounts** fall back to the stricter rules,
  where bypassing the notebook UI is itself a termination reason.

## Starting everything in one command

`scripts/start-ai.sh` brings the stack up in order and is safe to run twice:

```bash
scripts/start-ai.sh
MODEL=/path/to/stheno.gguf scripts/start-ai.sh
```

1. **Tunnel.** Checks the `cloudflared` container, restarts it if the public
   hostname answers HTTP 530 (connector down). A 502 is treated as healthy: the
   tunnel is registered and only the origin is still missing.
2. **CPU.** Switches `tuned` to `throughput-performance` and the cpufreq
   governor to `performance` if either slipped. Needs sudo only when it changes
   something, and warns if the laptop is on battery.
3. **Model.** Starts `~/.local/llama-cpp/start-server.sh` with Stheno unless the
   same model is already answering on `:5001`. A different model is stopped and
   replaced, so switching between Stheno and the 4B is one command. Then it
   fetches the public URL to prove the whole path works.

`PORT`, `HOST`, `CTX`, `THREADS`, `MODEL`, `RESTART`, `PUBLIC_URL` and
`MODEL_LOG` are environment overrides; the defaults match the local CPU setup.

## Turning the screen off without stopping the server

```bash
scripts/screen-off.sh          # panel off
scripts/screen-off.sh on       # or just press a key
scripts/screen-off.sh status
```

This is DPMS only: the model server, the web app and the tunnel keep running.
Hyprland 0.57 uses Lua dispatchers (`hl.dsp.dpms("off")`); older releases use
`hyprctl dispatch dpms off`, and the script tries both. It also re-sends DPMS
off if a stale `hypridle` resume event turns the panel back on, which is what
caused the flicker.

DPMS is not an idle inhibitor. `hypridle` still suspends the machine after 15
minutes without input, so for an unattended night use the caffeine toggle or
`scripts/overnight.sh` as well.

## Keeping the CPU at performance

The install-time udev rule used to switch to `laptop-battery-powersave` whenever
*any* `power_supply` went offline. USB-C ports register as power supplies too, so
unplugging a monitor changed the profile even with the charger connected. Run
this once to fix the rule and install a 15-second guard:

```bash
scripts/install-power-guard.sh
```

The corrected `/etc/udev/rules.d/99-tuned-power.rules` only reacts to the Mains
adapter. `greenroom-power-guard.timer` re-applies `throughput-performance` and
the `performance` governor while on AC, so a thermal-degradation event from
`tuned-ppd` or a power-profile click in the shell cannot leave the CPU slow.
On battery the guard does nothing, so the powersave profile still applies.

## Keeping the laptop awake overnight

This machine runs Hyprland with `hypridle`, which locks at 5 minutes, turns the
panel off at 10, and **suspends at 15 minutes of no input**. Overnight that kills
the app and any model tab.

**Use the caffeine (always-active) toggle in the Hyprland bar.** It blocks lock,
DPMS, and suspend in one click, and you already have a monitor toggle for the
screen. That is the simplest path and needs nothing from this repo.

`scripts/overnight.sh` is the terminal equivalent, for when you want it before
the bar is up or scripted into a routine:

```bash
scripts/overnight.sh start    # before bed
scripts/overnight.sh status
scripts/overnight.sh stop     # in the morning
```

`start` holds a `systemd-inhibit --what=sleep:handle-lid-switch` lock and runs a
temporary hypridle config with the suspend listener removed; lock and DPMS still
happen. `stop` restores `~/.config/demonshot/hypridle.conf` and releases the
lock. Keep it plugged in with the lid closed.

Neither option starts the app or the model server. Start those first (or the
Colab notebook), then enable caffeine.

## Auth and user identity

There is no account system. The login is still the single shared password from
milestone 1, and the chat milestone keeps that gate. The data layer is prepared
for profile-only login in a later milestone.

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

When profile login lands, only `getCurrentUserId()` and the login page need to
change.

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

## Chat API

| Route | Method | Behavior |
| --- | --- | --- |
| `/api/chats` | `GET` | Calls `getCurrentUserId()` and returns only that user's chats, newest first. |
| `/api/chats` | `POST` | Accepts `{ "character_id": "..." }`. The character must be public or owned by the current user. Creates the chat and inserts the greeting as the first assistant message, filling `{{user}}` with the default persona's call name. |
| `/api/chats/[id]` | `GET` | Calls `getCurrentUserId()` and returns the chat only when `id AND user_id` match; 404 otherwise. |
| `/api/chats/[id]` | `PUT` | Accepts `{ "persona_id": "..." }`. The persona must belong to the current user; updates only that owned chat. |
| `/api/personas` | `GET`, `POST` | Lists the current user's personas and creates one. |
| `/api/personas/[id]` | `PUT`, `DELETE` | Edits or deletes an owned persona. Deleting the default promotes the oldest remaining one. |
| `/api/personas/[id]/default` | `POST` | Marks an owned persona as the default for new chats. |
| `/api/chats/[id]/messages` | `POST` | Calls `getCurrentUserId()`, loads the owned chat, validates the message, assembles the prompt, calls the model server-side, and saves the user message and reply in one transaction. |

The model is never called from the browser. `LLM_BASE_URL`, `LLM_API_KEY`, and
`LLM_MODEL` are read on the server in `lib/llm.ts`. Chat replies are
non-streaming in this milestone: the UI shows a typing indicator, then renders
the complete reply. Before sending, the stored greeting is folded into the
system prompt and consecutive same-role messages are merged, so chat templates
that require alternating `user`/`assistant` messages receive a valid user-first
history. The system prompt puts the character sheet, example dialogue, and user
persona first, then ends with the roleplay rules, so small models keep the
scene constraints in view.

Actions wrapped in `*italics*` are narration, not speech. The rules ask for
third person there, and `cleanReply` repairs first-person drift after the reply
arrives: `*I take your hand*` becomes `*she takes your hand*`. Only italic
spans are touched; spoken text outside the asterisks keeps its normal first
person (`"I just want to"`). Each character stores a pronoun set, so the
narration uses she/her, he/him, or they/them; it falls back to the first name
when no pronoun is set. A name used as the subject or possessive becomes the
pronoun (`*Iroha Natsume takes your hand*` becomes `*she takes your hand*`),
and a name in object position is shortened to the first name, because "Iroha
Natsume takes your hand" reads like a formal introduction.

The newest user message also gets a hidden OOC note for the model only. It asks
the character to answer the line directly instead of dodging, changing the
subject, or asking a clarifying question. The note is not saved to the
database. Requests also send `top_p=0.9` and small frequency/presence penalties
to break repetitive fallback phrases.

### Roleplay adherence

The rules ask the model to answer the current line directly, even when the
character is guarded or the scene is tense. A guarded persona changes the tone,
not whether the question is answered. The hidden OOC note is the strongest
lever because it is the last thing the model sees before replying.

A 4B model still has limits. For intimate, tense, or emotionally complex scenes
it may answer in a single word, stay in character but avoid the emotional core,
or fall back on describing the setting. If that matters more than speed, use a
7B or 8B uncensored roleplay model at Q4_K_M. Dolphin 2.9 Llama 3 8B, Noromaid
8B, and Stheno 8B are reasonable starting points. Expect roughly 2.5 to 3
tokens/sec on this CPU with `-fa off`, or about 15 seconds for a short reply.
Keep the same OpenAI-compatible server and environment variables.

Also check the character's persona. A persona that says “guarded” or “keeps her
own counsel” will read as evasive. If you want direct engagement, write the
persona as direct, or add “guarded in tone, but answers direct questions” to the
persona.

## Database notes

- `users` was added in milestone 2. `getCurrentUserId()` inserts the row with
  `ON CONFLICT DO NOTHING`.
- `characters` carries the persona, pronouns, greeting, example dialogue, tags,
  avatar URL, visibility, and timestamps.
- `messages.parent_id` points at another message, and `is_active` marks the
  currently selected swipe. Both are in place for regenerate support.
- `messages` also carries `user_id`. The column list in the original brief does
  not show it, but the "user_id on all tables" rule wins.
- `personas` holds every identity you roleplay as. `chats.persona_id` picks one
  for a scene; `user_settings.default_persona_id` is used when a chat has none
  (or after the selected persona is deleted). Both foreign keys are
  `ON DELETE SET NULL`.
- `personas.call_name` is the short name the character says. If it is empty, the
  first word of `display_name` is used, so `Iroha Natsume` becomes `Iroha`.
- Chat prompt assembly reads the chat's persona call name and description, then
  `user_settings` for temperature. A missing persona falls back to the default,
  then to `"User"` with an empty description.
- Migration `0002` backfills one persona per user from the old
  `user_settings.display_name` / `user_persona` columns, assigns it to every
  existing chat, and then drops those two columns.
- Migration `0003` adds `characters.pronouns` and infers a starting pronoun set
  from each character's existing tagline, description, and persona text.
- Migration `0004` adds `personas.call_name` and backfills it with the first
  word of each persona's display name.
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
- **Mobile:** five-item bottom tab bar, 44px+ tap targets, safe-area padding,
  no horizontal scroll at 360px.

## Project layout

```text
app/
  (app)/                authenticated shell
    page.tsx            Discover
    characters/         My Characters, detail, edit
    create/             character form
    chats/              conversation list and chat screen
    settings/           appearance, persona manager, and account
  api/
    auth/               login and logout
    characters/         character CRUD
    chats/              chat list, chat detail, send message, switch persona
    personas/           persona CRUD and default selection
  login/                password gate
  globals.css           theme tokens and base styles
components/
  app-chrome.tsx        app shell, fullscreen chat mode, mobile chrome
  character-*.tsx       card, browser, form, actions
  chat-view.tsx         fullscreen chat history, composer, typing indicator
  chat-persona-button.tsx  per-chat persona picker
  persona-manager.tsx   persona list, editor, default selection
  start-chat-button.tsx creates a chat from a character page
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
  chat-schema.ts        shared chat message and persona-selection validation
  chat-prompt.ts        system prompt and history budget assembly
  chats.ts              chat DTO types
  chats-data.ts         server-only chat and message queries
  llm.ts                server-only OpenAI-compatible chat call
  rich-text.ts          roleplay *italic* and **bold** tokenizer
  persona-schema.ts     shared persona validation
  personas.ts           persona DTO types
  personas-data.ts      server-only persona queries and default handling
  user-profile.ts       account name and generation defaults
  roleplay.ts           prompt rules, stop sequences, token estimate, trimmer
  action-narration.ts   converts italic first-person actions to third person
  db/schema.ts          Drizzle schema
  db/index.ts           Postgres client
colab/
  greenroom-gpu.ipynb   runs the model on a Colab GPU behind a tunnel
scripts/
  start-ai.sh           checks the tunnel, pins CPU performance, starts the model
  screen-off.sh         turns the panel off without stopping anything
  power-guard.sh        re-applies performance while on AC (systemd timer)
  install-power-guard.sh  installs the udev rule and guard timer (sudo)
  overnight.sh          blocks suspend/lid-suspend for an overnight session
  point-model.sh        rewrites LLM_BASE_URL and restarts the app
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
11. Open a character and press Chat. A chat is created, the greeting appears,
    and the conversation shows up in `/chats`.
12. Send a message. The waiting indicator appears, the reply renders when the
    model finishes, and a reload keeps both messages in order.
13. Press Enter to send and Shift+Enter for a newline. The send button stays
    disabled for an empty message.
14. Point `LLM_BASE_URL` at a wrong port and send a message. An error toast
    appears and the typed message is restored.
15. Open a chat that belongs to the current user, then try a random chat UUID.
    Owned chats load; unknown ids return 404.
16. Delete a character that has chats. Its conversations disappear from
    `/chats` through the cascade.
17. Resize to 360px. The bottom tab bar has five items including Settings, tap
    targets are at least 44px, and there is no horizontal scroll.
18. Tab through the shell and the chat composer. Focus is visible and neutral.
19. Toggle the theme. The neutral palette inverts and the choice persists.
20. Run `bun run test`, `bun run typecheck`, and `bun run build`.
21. Run `grep -ri "gradient" app components` and confirm it returns nothing.
22. In `/settings`, create two personas with different names and descriptions.
    The first is marked Default; edit a persona and confirm the list updates.
23. Press Default on the second persona. Give it a full name and a shorter call
    name, then open a new chat and confirm it starts with the second persona and
    the greeting uses the call name.
24. In an existing chat, open the persona button in the header, pick the other
    persona, and send a message. The reply uses the new name.
25. Delete the default persona. The oldest remaining persona becomes the
    default, and chats that used the deleted one fall back to it.
26. Delete every persona. Sending a message still works and addresses you as
    &quot;User&quot; with no persona description.

## Not in this milestone

- Streaming replies, regenerate, swipes, continue, stop, and the history sidebar
- Password-profile login and the users/profile flow
- Per-chat generation settings, the settings editor, `/api/health`, and chat
  rate limiting
- Character Card import/export and avatar file upload
- Seed data, Playwright smoke test, and the full deploy checklist

Each of these is called out in a placeholder page or in the README rather than
faked.
````

### `app/(app)/characters/[id]/page.tsx`

````tsx
// path: app/(app)/characters/[id]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterActions } from "@/components/character-actions";
import { StartChatButton } from "@/components/start-chat-button";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getVisibleCharacter } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const character = await getVisibleCharacter(id, userId);

  if (!character) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar src={character.avatar_url} name={character.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl text-neutral-100 sm:text-4xl">
              {character.name}
            </h1>
            <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-xs capitalize text-neutral-400">
              {character.visibility}
            </span>
          </div>
          {character.tagline ? (
            <p className="mt-2 text-lg leading-7 text-neutral-300">
              {character.tagline}
            </p>
          ) : null}
          {character.tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {character.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-neutral-800 py-4">
        <StartChatButton characterId={character.id} />
        {character.is_owner ? (
          <ButtonLink
            href={`/characters/${character.id}/edit`}
            variant="secondary"
          >
            Edit
          </ButtonLink>
        ) : null}
        <CharacterActions
          character={character}
          redirectAfterDelete
          showEdit={false}
        />
      </div>

      <Card className="mt-8 p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">About</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-neutral-300">
          {character.description || "No description yet."}
        </p>
      </Card>
    </article>
  );
}
````

### `app/(app)/chats/page.tsx`

````tsx
// path: app/(app)/chats/page.tsx
import { ChevronRight, MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listChatsForUser } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chats",
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export default async function ChatsPage() {
  const userId = await getCurrentUserId();
  const chats = await listChatsForUser(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">Chats</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Your conversations
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Every chat you have started, with the latest reply on top.
          </p>
        </div>
        <ButtonLink href="/characters" variant="secondary">
          Find a character
        </ButtonLink>
      </header>

      {chats.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={MessagesSquare}
            title="No conversations yet"
            description="Open a character and press Chat. The greeting starts the scene, then every message is saved here."
            action={<ButtonLink href="/characters">See my characters</ButtonLink>}
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link
                href={`/chats/${chat.id}`}
                className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:bg-neutral-800 md:gap-4 md:p-5"
              >
                <Avatar
                  src={chat.character.avatar_url}
                  name={chat.character.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="truncate font-serif text-lg text-neutral-100">
                      {chat.character.name}
                    </h2>
                    <time
                      dateTime={chat.updated_at}
                      className="shrink-0 text-xs text-neutral-500"
                    >
                      {dateFormatter.format(new Date(chat.updated_at))}
                    </time>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm leading-6 text-neutral-400">
                    {chat.last_message ||
                      chat.character.tagline ||
                      "No messages yet."}
                  </p>
                </div>
                <ChevronRight
                  className="size-4 shrink-0 text-neutral-500"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
````

### `app/(app)/chats/[id]/page.tsx`

````tsx
// path: app/(app)/chats/[id]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatView } from "@/components/chat-view";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getChatForUser } from "@/lib/chats-data";
import { listPersonas } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const [chat, personas] = await Promise.all([
    getChatForUser(id, userId),
    listPersonas(userId),
  ]);

  if (!chat) {
    notFound();
  }

  return (
    <ChatView
      chatId={chat.id}
      character={chat.character}
      initialMessages={chat.messages}
      initialPersona={chat.persona}
      personas={personas}
    />
  );
}
````

### `app/(app)/chats/loading.tsx`

````tsx
// path: app/(app)/chats/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function ChatListLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading chats</span>
      <Skeleton className="h-4 w-16" />
      <Skeleton className="mt-3 h-10 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 md:gap-4 md:p-5"
          >
            <Skeleton className="size-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40 max-w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
````

### `app/(app)/chats/[id]/loading.tsx`

````tsx
// path: app/(app)/chats/[id]/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function ChatLoading() {
  return (
    <div
      className="mx-auto flex h-[calc(100dvh-17rem)] min-h-[28rem] max-w-3xl flex-col md:h-[calc(100dvh-8rem)]"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading chat</span>
      <header className="flex items-center gap-3 pb-4">
        <Skeleton className="size-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900">
        <div className="flex-1 space-y-4 p-4 md:p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className={index % 2 === 0 ? "flex justify-start" : "flex justify-end"}
            >
              <Skeleton
                className={
                  index % 2 === 0
                    ? "h-16 w-3/5 rounded-2xl"
                    : "h-12 w-2/5 rounded-2xl"
                }
              />
            </div>
          ))}
        </div>
        <div className="border-t border-neutral-800 p-3 md:p-4">
          <Skeleton className="h-[52px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
````

### `app/(app)/layout.tsx`

````tsx
// path: app/(app)/layout.tsx
import { AppChrome } from "@/components/app-chrome";
import { ToastProvider } from "@/components/ui/toast";
import { requireSession } from "@/lib/session";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();

  return (
    <ToastProvider>
      <AppChrome>{children}</AppChrome>
    </ToastProvider>
  );
}
````

### `app/layout.tsx`

````tsx
// path: app/layout.tsx
import type { Metadata, Viewport } from "next";

import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";

const themeScript = `(function(){try{var t=localStorage.getItem("greenroom-theme");if(t==="light"){document.documentElement.classList.add("light");document.documentElement.style.colorScheme="light";}}catch(e){}})();`;

export const metadata: Metadata = {
  title: {
    default: "Greenroom",
    template: "%s | Greenroom",
  },
  description:
    "A private greenroom for the characters you write and the conversations you keep.",
  applicationName: "Greenroom",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
````

### `app/(app)/settings/page.tsx`

````tsx
// path: app/(app)/settings/page.tsx
import type { Metadata } from "next";

import { LogoutButton } from "@/components/logout-button";
import { PersonaManager } from "@/components/persona-manager";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUserId } from "@/lib/auth";
import { listPersonas } from "@/lib/personas-data";

export const metadata: Metadata = {
  title: "Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const userId = await getCurrentUserId();
  const personas = await listPersonas(userId);

  return (
    <div className="max-w-2xl">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl">Settings</h1>
        <p className="mt-2 leading-7 text-muted">
          How this greenroom looks, who you are in the scene, and how the model
          answers.
        </p>
      </header>

      <div className="mt-8 space-y-4">
        <section
          aria-labelledby="appearance-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="appearance-heading" className="font-serif text-xl">
                Appearance
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Dark is the default. Light inverts the same neutral palette.
              </p>
            </div>
            <ThemeToggle />
          </div>
        </section>

        <section
          aria-labelledby="persona-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <h2 id="persona-heading" className="font-serif text-xl">
            You, in the story
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Build a persona for each role you play. A character reads the one
            picked in its chat before every reply, so it treats you as a person
            with a history rather than a stranger. It is part of the prompt that
            is cached after the first message in a chat, so later replies are
            not slower.
          </p>
          <PersonaManager initialPersonas={personas} />
        </section>

        <section
          aria-labelledby="account-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <h2 id="account-heading" className="font-serif text-xl">
            Account
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            This build has one shared password and one local user. Sessions last
            seven days.
          </p>
          <div className="mt-4">
            <LogoutButton />
          </div>
        </section>

        <section
          aria-labelledby="defaults-heading"
          className="rounded-2xl border border-dashed border-border p-5 md:p-6"
        >
          <h2 id="defaults-heading" className="font-serif text-xl">
            Chat defaults
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Temperature stays at 0.9 and reply length is capped at 70 tokens.
            A chat without a persona falls back to the default one, then to a
            neutral &quot;User&quot;.
          </p>
        </section>
      </div>
    </div>
  );
}
````

### `app/api/chats/route.ts`

````ts
// path: app/api/chats/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { toFieldErrors } from "@/lib/character-schema";
import { getVisibleCharacter } from "@/lib/characters-data";
import { startChatInputSchema } from "@/lib/chat-schema";
import {
  createChatForCharacter,
  listChatsForUser,
} from "@/lib/chats-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const chats = await listChatsForUser(userId);
    return NextResponse.json({ chats });
  } catch (error) {
    console.error("GET /api/chats failed", error);
    return NextResponse.json(
      { error: "Could not load chats." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCurrentUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the chat as JSON." },
        { status: 400 },
      );
    }

    const parsed = startChatInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Choose a valid character.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const character = await getVisibleCharacter(
      parsed.data.character_id,
      userId,
    );
    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    const chat = await createChatForCharacter(userId, character);

    return NextResponse.json(
      {
        chat: {
          id: chat.id,
          character_id: character.id,
          title: chat.title,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/chats failed", error);
    return NextResponse.json(
      { error: "Could not start the chat." },
      { status: 500 },
    );
  }
}
````

### `app/api/chats/[id]/route.ts`

````ts
// path: app/api/chats/[id]/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid, toFieldErrors } from "@/lib/character-schema";
import { chatPersonaInputSchema } from "@/lib/chat-schema";
import { getChatForUser, updateChatPersona } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    return NextResponse.json({ chat });
  } catch (error) {
    console.error("GET /api/chats/[id] failed", error);
    return NextResponse.json(
      { error: "Could not load the chat." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the persona as JSON." },
        { status: 400 },
      );
    }

    const parsed = chatPersonaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Choose a valid persona.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const persona = await updateChatPersona({
      chatId: id,
      userId,
      personaId: parsed.data.persona_id,
    });

    if (!persona) {
      return notFound();
    }

    return NextResponse.json({ persona });
  } catch (error) {
    console.error("PUT /api/chats/[id] failed", error);
    return NextResponse.json(
      { error: "Could not switch the persona." },
      { status: 500 },
    );
  }
}
````

### `app/api/chats/[id]/messages/route.ts`

````ts
// path: app/api/chats/[id]/messages/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { firstNameOf } from "@/lib/action-narration";
import {
  buildPromptMessages,
  buildSystemPrompt,
  parseContextBudget,
} from "@/lib/chat-prompt";
import { chatMessageInputSchema } from "@/lib/chat-schema";
import { toFieldErrors, isUuid } from "@/lib/character-schema";
import { getChatForUser, saveExchange } from "@/lib/chats-data";
import { callChatCompletion, LlmError } from "@/lib/llm";
import {
  buildReplyDirective,
  buildStopSequences,
  cleanReply,
  REPLY_MAX_TOKENS,
} from "@/lib/roleplay";
import { getUserProfile } from "@/lib/user-profile";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the message as JSON." },
        { status: 400 },
      );
    }

    const parsed = chatMessageInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Write a message first.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    const profile = await getUserProfile(userId);
    const persona = chat.persona;
    // The selected persona names and describes you to the character. Use the
    // short call name first, then the first word of the full name, then the
    // account name.
    const userName =
      persona?.call_name.trim() ||
      firstNameOf(persona?.display_name ?? "") ||
      profile.displayName;
    const userPersona = persona?.persona ?? "";

    const systemPrompt = buildSystemPrompt({
      character: {
        name: chat.character.name,
        pronouns: chat.character.pronouns,
        tagline: chat.character.tagline,
        description: chat.character.description,
        persona: chat.character.persona,
        exampleDialogue: chat.character.example_dialogue,
      },
      userName,
      userPersona,
    });

    const history = [
      ...chat.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      { role: "user" as const, content: parsed.data.content },
    ];

    const prompt = buildPromptMessages({
      systemPrompt,
      history,
      budget: parseContextBudget(process.env.CONTEXT_BUDGET),
      reserve: REPLY_MAX_TOKENS + 64,
      replyDirective: buildReplyDirective(chat.character.name, userName),
    });

    const rawReply = await callChatCompletion({
      messages: prompt,
      temperature: profile.temperature,
      stop: buildStopSequences(userName),
    });

    const reply = cleanReply(
      rawReply,
      chat.character.name,
      chat.character.pronouns,
    );
    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty reply. Try again." },
        { status: 502 },
      );
    }

    const exchange = await saveExchange({
      chatId: id,
      userId,
      userContent: parsed.data.content,
      replyContent: reply,
    });

    return NextResponse.json(
      {
        user_message: exchange.userMessage,
        reply: exchange.reply,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("POST /api/chats/[id]/messages failed", error);
    return NextResponse.json(
      { error: "Could not send the message." },
      { status: 500 },
    );
  }
}
````

### `components/app-chrome.tsx`

````tsx
// path: components/app-chrome.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { DesktopRail, MobileHeader, MobileTabBar } from "@/components/nav";
import { cn } from "@/lib/utils";

const CHAT_ROOM = /^\/chats\/[^/]+\/?$/;

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const fullscreen = CHAT_ROOM.test(pathname);

  return (
    <div
      className={cn(
        "min-h-dvh bg-neutral-950 text-neutral-100",
        fullscreen && "h-dvh",
      )}
    >
      <Link href="#main" className="skip-link">
        Skip to content
      </Link>

      <DesktopRail />
      {fullscreen ? null : <MobileHeader />}

      <main
        id="main"
        className={cn("md:pl-[76px]", fullscreen && "h-full")}
      >
        <div
          className={cn(
            "mx-auto w-full max-w-6xl px-4 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10",
            fullscreen && "h-full max-w-none p-0 md:px-0 md:pb-0 md:pt-0",
          )}
        >
          {children}
        </div>
      </main>

      {fullscreen ? null : <MobileTabBar />}
    </div>
  );
}
````

### `components/character-form.tsx`

````tsx
// path: components/character-form.tsx
"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  characterInputSchema,
  toFieldErrors,
  type CharacterPronouns,
  type CharacterVisibility,
} from "@/lib/character-schema";
import type { CharacterDto } from "@/lib/characters";
import { estimateTokens } from "@/lib/roleplay";

type FormValues = {
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string;
  tags: string;
  visibility: CharacterVisibility;
};

function initialValues(initial?: CharacterDto): FormValues {
  return {
    name: initial?.name ?? "",
    pronouns: initial?.pronouns ?? "they/them",
    tagline: initial?.tagline ?? "",
    description: initial?.description ?? "",
    persona: initial?.persona ?? "",
    greeting: initial?.greeting ?? "",
    exampleDialogue: initial?.example_dialogue ?? "",
    avatarUrl: initial?.avatar_url ?? "",
    tags: initial?.tags.join(", ") ?? "",
    visibility: initial?.visibility ?? "private",
  };
}

function describedBy(id: string, error?: string, hint?: string) {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

function countSentences(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[^.!?…]+[.!?…]+(?:["'”’*)]*)?/g);
  return matches ? matches.length : 1;
}

function tagPreview(value: string) {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ).slice(0, 8);
}

function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-neutral-200">
          {label}
          {required ? (
            <span className="ml-1 text-neutral-500" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {error ? (
          <span id={`${id}-error`} className="text-xs text-neutral-300">
            {error}
          </span>
        ) : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-5 text-neutral-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function CharacterForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: CharacterDto;
}) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>(() => initialValues(initial));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(values.persona);
  const greetingSentences = countSentences(values.greeting);
  const previewTags = tagPreview(values.tags);
  const hasErrors = Object.keys(fieldErrors).length > 0;

  function updateValue<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = characterInputSchema.safeParse({
      name: values.name,
      pronouns: values.pronouns,
      tagline: values.tagline,
      description: values.description,
      persona: values.persona,
      greeting: values.greeting,
      example_dialogue: values.exampleDialogue,
      avatar_url: values.avatarUrl,
      tags: values.tags,
      visibility: values.visibility,
    });

    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      const firstField = Object.keys(fields)[0];
      if (firstField) {
        document.getElementById(firstField)?.focus();
      }
      toast.error(firstField ? fields[firstField] : "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const endpoint =
        mode === "create"
          ? "/api/characters"
          : `/api/characters/${initial?.id ?? ""}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            character?: CharacterDto;
            error?: string;
            fields?: Record<string, string>;
          }
        | null;

      if (!response.ok || !data?.character) {
        if (data?.fields) {
          setFieldErrors(data.fields);
          const firstField = Object.keys(data.fields)[0];
          if (firstField) {
            document.getElementById(firstField)?.focus();
          }
        }
        toast.error(data?.error ?? "Could not save the character.");
        return;
      }

      toast.success(
        mode === "create" ? "Character created." : "Character updated.",
      );
      router.push(`/characters/${data.character.id}`);
      router.refresh();
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {hasErrors ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Check the highlighted fields and try again.
        </div>
      ) : null}

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Basics</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The name and description people see when they meet this character.
        </p>

        <div className="mt-5 space-y-5">
          <Field id="name" label="Name" error={fieldErrors.name} required>
            <Input
              id="name"
              value={values.name}
              onChange={(event) => updateValue("name", event.target.value)}
              maxLength={80}
              autoComplete="off"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={describedBy("name", fieldErrors.name)}
              placeholder="Mara Vale"
            />
          </Field>

          <Field
            id="pronouns"
            label="Pronouns"
            error={fieldErrors.pronouns}
            hint="Used for narration in italic actions. The character still speaks in first person."
          >
            <select
              id="pronouns"
              value={values.pronouns}
              onChange={(event) =>
                updateValue(
                  "pronouns",
                  event.target.value as CharacterPronouns,
                )
              }
              aria-invalid={fieldErrors.pronouns ? true : undefined}
              aria-describedby={describedBy(
                "pronouns",
                fieldErrors.pronouns,
                "hint",
              )}
              className="h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100"
            >
              <option value="she/her">She / her</option>
              <option value="he/him">He / him</option>
              <option value="they/them">They / them</option>
            </select>
          </Field>

          <Field
            id="tagline"
            label="Tagline"
            error={fieldErrors.tagline}
            hint="One short line. Optional."
          >
            <Input
              id="tagline"
              value={values.tagline}
              onChange={(event) => updateValue("tagline", event.target.value)}
              maxLength={120}
              aria-invalid={fieldErrors.tagline ? true : undefined}
              aria-describedby={describedBy("tagline", fieldErrors.tagline, "hint")}
              placeholder="A cartographer who maps places that do not exist."
            />
          </Field>

          <Field
            id="description"
            label="Description"
            error={fieldErrors.description}
            hint="Shown on the character page. Optional."
          >
            <Textarea
              id="description"
              value={values.description}
              onChange={(event) => updateValue("description", event.target.value)}
              maxLength={1000}
              rows={4}
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={describedBy("description", fieldErrors.description, "hint")}
              placeholder="A quiet traveler with a dry sense of humor."
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Voice</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The private instructions the model follows and the first thing it says.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="persona"
            label="Persona"
            error={fieldErrors.persona}
            required
            hint="Describe personality, background and how they speak. Keep it focused."
          >
            <Textarea
              id="persona"
              value={values.persona}
              onChange={(event) => updateValue("persona", event.target.value)}
              maxLength={4000}
              rows={8}
              aria-invalid={fieldErrors.persona ? true : undefined}
              aria-describedby={describedBy("persona", fieldErrors.persona, "hint")}
              placeholder="Mara is patient and observant. She speaks in short, precise sentences, but softens when someone is lost."
            />
            <p className="mt-1.5 text-right text-xs text-neutral-400">
              ≈ {personaTokens} tokens <span className="text-neutral-500">(chars / 4)</span>
            </p>
          </Field>

          <Field
            id="greeting"
            label="Greeting"
            error={fieldErrors.greeting}
            hint="The first message in every chat. Keep it 2-4 sentences."
          >
            <Textarea
              id="greeting"
              value={values.greeting}
              onChange={(event) => updateValue("greeting", event.target.value)}
              maxLength={1000}
              rows={5}
              aria-invalid={fieldErrors.greeting ? true : undefined}
              aria-describedby={describedBy("greeting", fieldErrors.greeting, "hint")}
              placeholder="*She looks up from the map spread across the table.* You are late. Or early, depending on which road you took."
            />
            {greetingSentences > 4 ? (
              <p className="mt-1.5 text-xs text-neutral-400">
                This greeting is {greetingSentences} sentences. 2–4 is recommended.
              </p>
            ) : null}
          </Field>

          <Field
            id="example_dialogue"
            label="Example dialogue"
            error={fieldErrors.example_dialogue}
            hint={
              <>
                Write short examples (2-4 sentences each). The AI copies their
                length and style. Use the format <code>{"{{user}}: ..."}</code> /{" "}
                <code>{"{{char}}: ..."}</code>.
              </>
            }
          >
            <Textarea
              id="example_dialogue"
              value={values.exampleDialogue}
              onChange={(event) =>
                updateValue("exampleDialogue", event.target.value)
              }
              maxLength={3000}
              rows={7}
              aria-invalid={fieldErrors.example_dialogue ? true : undefined}
              aria-describedby={describedBy("example_dialogue", fieldErrors.example_dialogue, "hint")}
              placeholder={`{{user}}: I didn't expect to see you here.\n{{char}}: *She glances up, a little surprised.* Neither did I. You're early.`}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Presentation</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Optional details for the character card.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="avatar_url"
            label="Avatar URL"
            error={fieldErrors.avatar_url}
            hint="Paste an https:// image URL. File uploads are not available yet."
          >
            <Input
              id="avatar_url"
              type="url"
              value={values.avatarUrl}
              onChange={(event) => updateValue("avatarUrl", event.target.value)}
              aria-invalid={fieldErrors.avatar_url ? true : undefined}
              aria-describedby={describedBy("avatar_url", fieldErrors.avatar_url, "hint")}
              placeholder="https://example.com/mara.jpg"
            />
          </Field>

          <Field
            id="tags"
            label="Tags"
            error={fieldErrors.tags}
            hint="Comma separated, up to 8. Tags are saved lowercase."
          >
            <Input
              id="tags"
              value={values.tags}
              onChange={(event) => updateValue("tags", event.target.value)}
              aria-invalid={fieldErrors.tags ? true : undefined}
              aria-describedby={describedBy("tags", fieldErrors.tags, "hint")}
              placeholder="mystery, slow burn, traveler"
            />
            {previewTags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {previewTags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            ) : null}
          </Field>

          <Field
            id="visibility"
            label="Visibility"
            error={fieldErrors.visibility}
            hint="Public characters appear in Discover. Private ones only appear in My Characters."
          >
            <select
              id="visibility"
              value={values.visibility}
              onChange={(event) =>
                updateValue(
                  "visibility",
                  event.target.value as CharacterVisibility,
                )
              }
              aria-invalid={fieldErrors.visibility ? true : undefined}
              aria-describedby={describedBy("visibility", fieldErrors.visibility, "hint")}
              className="h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100"
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <ButtonLink
          href={initial ? `/characters/${initial.id}` : "/characters"}
          variant="secondary"
        >
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving
            </>
          ) : mode === "create" ? (
            "Create character"
          ) : (
            "Save changes"
          )}
        </Button>
      </div>

      <p className="text-right text-xs text-neutral-500">
        <Link href="/characters" className="hover:text-neutral-300">
          Back to My Characters
        </Link>
      </p>
    </form>
  );
}
````

### `components/chat-view.tsx`

````tsx
// path: components/chat-view.tsx
"use client";

import { ChevronLeft, Loader2, Send } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { ChatPersonaButton } from "@/components/chat-persona-button";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { ChatCharacterFullDto, ChatMessageDto } from "@/lib/chats";
import type { PersonaSummary } from "@/lib/personas";
import { parseRichText } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/** Renders *italic* and **bold** spans without injecting HTML. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((token, index) => {
        if (token.kind === "bold") {
          return (
            <strong key={index} className="font-semibold text-neutral-100">
              {token.value}
            </strong>
          );
        }
        if (token.kind === "italic") {
          return (
            <em key={index} className="italic">
              {token.value}
            </em>
          );
        }
        return <span key={index}>{token.value}</span>;
      })}
    </>
  );
}

export function ChatView({
  chatId,
  character,
  initialMessages,
  initialPersona,
  personas,
}: {
  chatId: string;
  character: ChatCharacterFullDto;
  initialMessages: ChatMessageDto[];
  initialPersona: PersonaSummary | null;
  personas: PersonaSummary[];
}) {
  const toast = useToast();
  const [messages, setMessages] = useState(initialMessages);
  const [persona, setPersona] = useState(initialPersona);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    const root = document.documentElement;

    if (!viewport) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = root.style.overflow;

    const update = () => {
      if (viewport.height <= 0) {
        return;
      }
      root.style.setProperty("--chat-height", `${viewport.height}px`);
      root.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--chat-height");
      root.style.removeProperty("--chat-top");
      root.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    bottomRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "end",
    });
  }, [messages.length, pending]);

  useEffect(() => {
    const element = inputRef.current;
    if (!element) {
      return;
    }
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [input]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || pending) {
      return;
    }

    const optimistic: ChatMessageDto = {
      id: `pending-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setPending(true);
    setInput("");
    setMessages((current) => [...current, optimistic]);

    try {
      const response = await fetch(`/api/chats/${chatId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            user_message?: ChatMessageDto;
            reply?: ChatMessageDto;
            error?: string;
          }
        | null;

      if (!response.ok || !data?.user_message || !data.reply) {
        throw new Error(data?.error ?? "Could not send the message.");
      }

      const savedUserMessage = data.user_message;
      const savedReply = data.reply;

      setMessages((current) => [
        ...current.filter((message) => message.id !== optimistic.id),
        savedUserMessage,
        savedReply,
      ]);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      setMessages((current) =>
        current.filter((message) => message.id !== optimistic.id),
      );
      setInput(content);
      toast.error(
        error instanceof Error ? error.message : "Could not send the message.",
      );
    } finally {
      setPending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div
      className="fixed inset-x-0 flex flex-col overscroll-none bg-neutral-950 md:left-[76px]"
      style={{
        top: "var(--chat-top, 0px)",
        height: "var(--chat-height, 100dvh)",
      }}
    >
      <header className="grid h-16 shrink-0 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2 border-b border-neutral-800 px-2 md:h-[72px] md:px-4">
        <Link
          href="/chats"
          aria-label="Back to chats"
          className="grid size-11 place-items-center rounded-full text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>

        <Link
          href={`/characters/${character.id}`}
          className="mx-auto flex min-w-0 items-center gap-2.5 rounded-full px-2 py-1 transition-colors hover:bg-neutral-900"
        >
          <Avatar src={character.avatar_url} name={character.name} size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-serif text-lg leading-tight text-neutral-100 md:text-xl">
              {character.name}
            </span>
            <span className="block truncate text-xs leading-tight text-neutral-400">
              View character
            </span>
          </span>
        </Link>

        <ChatPersonaButton
          chatId={chatId}
          personas={personas}
          current={persona}
          onChange={setPersona}
        />
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-busy={pending}
        aria-label={`Conversation with ${character.name}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 md:px-6 md:py-8">
          {messages.length === 0 ? (
            <div className="grid min-h-[50dvh] place-items-center px-4 text-center">
              <div>
                <p className="font-serif text-xl text-neutral-100">
                  Start the scene
                </p>
                <p className="mt-1 text-sm text-neutral-400">
                  Send the first message to {character.name}.
                </p>
              </div>
            </div>
          ) : null}

          {messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={cn(
                  "flex gap-2.5",
                  isUser ? "justify-end" : "justify-start",
                )}
              >
                {isUser ? null : (
                  <Avatar
                    src={character.avatar_url}
                    name={character.name}
                    size="sm"
                    className="mt-0.5"
                  />
                )}

                <div
                  className={cn(
                    "min-w-0",
                    isUser
                      ? "max-w-[85%] sm:max-w-[75%]"
                      : "max-w-[88%] sm:max-w-[78%]",
                  )}
                >
                  {isUser ? null : (
                    <p className="mb-1 text-xs font-medium text-neutral-400">
                      {character.name}
                    </p>
                  )}
                  <div
                    className={cn(
                      "whitespace-pre-wrap break-words text-[15px] leading-7",
                      isUser
                        ? "rounded-2xl rounded-br-md bg-neutral-800 px-4 py-2.5 text-neutral-100"
                        : "text-neutral-200",
                    )}
                  >
                    <RichText text={message.content} />
                  </div>
                </div>
              </div>
            );
          })}

          {pending ? (
            <div className="flex items-start gap-2.5">
              <Avatar
                src={character.avatar_url}
                name={character.name}
                size="sm"
                className="mt-0.5"
              />
              <div className="flex h-10 items-center gap-1 rounded-full bg-neutral-800 px-4">
                <span className="size-1.5 rounded-full bg-neutral-400 motion-safe:animate-pulse" />
                <span className="size-1.5 rounded-full bg-neutral-400 [animation-delay:150ms] motion-safe:animate-pulse" />
                <span className="size-1.5 rounded-full bg-neutral-400 [animation-delay:300ms] motion-safe:animate-pulse" />
                <span className="sr-only">{character.name} is thinking…</span>
              </div>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={sendMessage}
        className="shrink-0 border-t border-neutral-800 bg-neutral-950 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-5 md:pt-4"
      >
        <div className="mx-auto w-full max-w-3xl">
          <label htmlFor="chat-message" className="sr-only">
            Message {character.name}
          </label>
          <div className="flex items-end gap-2 rounded-[1.75rem] border border-neutral-700 bg-neutral-900 p-1.5 pl-4 transition-colors focus-within:border-neutral-500 focus-within:ring-1 focus-within:ring-neutral-400">
            <Textarea
              ref={inputRef}
              id="chat-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={4000}
              disabled={pending}
              placeholder={`Message ${character.name}…`}
              className="max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent px-0 py-2.5 text-[15px] leading-6 placeholder:text-neutral-400 focus-visible:outline-none disabled:opacity-60"
            />
            <Button
              type="submit"
              disabled={pending || input.trim().length === 0}
              aria-label={pending ? `Waiting for ${character.name}` : "Send message"}
              className="size-11 shrink-0 rounded-full p-0"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-5" aria-hidden="true" />
              )}
            </Button>
          </div>

          {input.length > 3600 ? (
            <p
              className={cn(
                "mt-1.5 text-right text-[11px]",
                input.length >= 4000
                  ? "text-neutral-300"
                  : "text-neutral-400",
              )}
            >
              {input.length} / 4000
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
````

### `components/nav.tsx`

````tsx
// path: components/nav.tsx
"use client";

import {
  Home,
  MessagesSquare,
  Plus,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand, BrandMark } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/chats", label: "Chats", icon: MessagesSquare },
  { href: "/create", label: "Create", icon: Plus },
  {
    href: "/characters",
    label: "My Characters",
    shortLabel: "Characters",
    icon: Users,
  },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function DesktopRail() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-neutral-800 bg-neutral-900 py-5 md:flex">
      <Link href="/" aria-label="Greenroom, home" className="rounded-xl">
        <BrandMark />
      </Link>

      <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "grid size-11 place-items-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100",
                active && "bg-neutral-800 text-neutral-100",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 md:hidden">
      <Brand />
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-950 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 pt-2 text-[11px] font-medium text-neutral-400 transition-colors hover:text-neutral-100",
                  active && "text-neutral-100",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
````

### `components/start-chat-button.tsx`

````tsx
// path: components/start-chat-button.tsx
"use client";

import { Loader2, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function StartChatButton({ characterId }: { characterId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function startChat() {
    if (pending) {
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ character_id: characterId }),
      });
      const data = (await response.json().catch(() => null)) as
        | { chat?: { id?: string }; error?: string }
        | null;

      if (!response.ok || !data?.chat?.id) {
        throw new Error(data?.error ?? "Could not start the chat.");
      }

      router.push(`/chats/${data.chat.id}`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not start the chat.",
      );
      setPending(false);
    }
  }

  return (
    <Button type="button" onClick={startChat} disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Starting
        </>
      ) : (
        <>
          <MessageSquare className="size-4" aria-hidden="true" />
          Chat
        </>
      )}
    </Button>
  );
}
````

### `components/ui/avatar.tsx`

````tsx
// path: components/ui/avatar.tsx
"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "size-10 text-base",
  md: "size-12 text-lg",
  lg: "size-24 text-3xl",
};

const sizePixels = {
  sm: 40,
  md: 48,
  lg: 96,
};

export function Avatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-800 font-serif text-neutral-200",
        sizeClasses[size],
        className,
      )}
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          width={sizePixels[size]}
          height={sizePixels[size]}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
}
````

### `drizzle/0003_character_pronouns.sql`

````sql
-- path: drizzle/0003_character_pronouns.sql
ALTER TABLE "characters" ADD COLUMN "pronouns" text DEFAULT 'they/them' NOT NULL;--> statement-breakpoint
-- No pronoun field existed before, so infer a starting value from the text the
-- character already has. Anything ambiguous stays neutral and can be changed in
-- the character editor.
UPDATE "characters"
SET "pronouns" = CASE
	WHEN lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) ~ '(^|[^a-z])(she|her|hers|girl|woman|female|lady)([^a-z]|$)'
		AND lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) !~ '(^|[^a-z])(he|him|his|boy|man|male)([^a-z]|$)'
		THEN 'she/her'
	WHEN lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) ~ '(^|[^a-z])(he|him|his|boy|man|male)([^a-z]|$)'
		AND lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) !~ '(^|[^a-z])(she|her|hers|girl|woman|female|lady)([^a-z]|$)'
		THEN 'he/him'
	ELSE 'they/them'
END;
````

### `lib/auth.ts`

````ts
// path: lib/auth.ts
import "server-only";

import { z } from "zod";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { LOCAL_USER_ID } from "@/lib/user";

export {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
export type { Session } from "@/lib/session-token";

const userIdSchema = z.string().uuid();

/**
 * Returns the current user id and guarantees that a matching users row exists.
 *
 * Contract for every server query and route handler:
 * - Never read a user id from the request body, query string, headers, or form.
 * - Always call this function and use its return value.
 * - "My" reads:    WHERE user_id = :userId
 * - Owned writes:  WHERE id = :id AND user_id = :userId
 * - Public reads:  WHERE visibility = 'public' OR user_id = :userId
 *
 * Profile login replaces the DEV_USER_ID fallback with the user read from the
 * signed session cookie. No other data-access code should need to change.
 */
export async function getCurrentUserId(): Promise<string> {
  const userId = userIdSchema.parse(
    process.env.DEV_USER_ID?.trim() || LOCAL_USER_ID,
  );

  await db.insert(users).values({ id: userId }).onConflictDoNothing();

  return userId;
}
````

### `lib/character-schema.ts`

````ts
// path: lib/character-schema.ts
import { z } from "zod";

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

const optionalHttpUrl = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .url("Enter a valid URL.")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Use an http:// or https:// URL.",
    )
    .optional(),
);

function normalizeTags(value: unknown) {
  const raw =
    typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : value;

  if (!Array.isArray(raw)) {
    return raw;
  }

  const cleaned = raw
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(cleaned));
}

const tagsSchema = z.preprocess(
  normalizeTags,
  z
    .array(
      z
        .string()
        .max(24, "Each tag must be 24 characters or fewer."),
    )
    .max(8, "Use up to 8 tags."),
);

export const characterPronounsSchema = z.enum([
  "she/her",
  "he/him",
  "they/them",
]);

export type CharacterPronouns = z.infer<typeof characterPronounsSchema>;

export const characterInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(80, "Name must be 80 characters or fewer."),
  pronouns: characterPronounsSchema.default("they/them"),
  tagline: z
    .string()
    .trim()
    .max(120, "Tagline must be 120 characters or fewer.")
    .default(""),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer.")
    .default(""),
  persona: z
    .string()
    .trim()
    .min(1, "Persona is required.")
    .max(4000, "Persona must be 4000 characters or fewer."),
  greeting: z
    .string()
    .trim()
    .max(1000, "Greeting must be 1000 characters or fewer.")
    .default(""),
  example_dialogue: z
    .string()
    .trim()
    .max(3000, "Example dialogue must be 3000 characters or fewer.")
    .default(""),
  avatar_url: optionalHttpUrl,
  tags: tagsSchema.default([]),
  visibility: z.enum(["private", "public"]).default("private"),
});

export type CharacterInput = z.infer<typeof characterInputSchema>;
export type CharacterVisibility = CharacterInput["visibility"];

const uuidSchema = z.string().uuid();

export function isUuid(value: string) {
  return uuidSchema.safeParse(value).success;
}

export function toFieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fields[key]) {
      fields[key] = issue.message;
    }
  }

  return fields;
}
````

### `lib/characters.ts`

````ts
// path: lib/characters.ts
import {
  characterPronounsSchema,
  type CharacterInput,
  type CharacterPronouns,
  type CharacterVisibility,
} from "@/lib/character-schema";

export type CharacterDto = {
  id: string;
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  example_dialogue: string;
  avatar_url: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  created_at: string;
  updated_at: string;
  is_owner: boolean;
};

export type CharacterRow = {
  id: string;
  userId: string;
  name: string;
  pronouns: string;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  createdAt: Date;
  updatedAt: Date;
};

export function toCharacterDto(
  row: CharacterRow,
  currentUserId: string,
): CharacterDto {
  return {
    id: row.id,
    name: row.name,
    pronouns: characterPronounsSchema.parse(row.pronouns),
    tagline: row.tagline,
    description: row.description,
    persona: row.persona,
    greeting: row.greeting,
    example_dialogue: row.exampleDialogue,
    avatar_url: row.avatarUrl,
    tags: row.tags,
    visibility: row.visibility,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    is_owner: row.userId === currentUserId,
  };
}

export function characterInputToDb(input: CharacterInput) {
  return {
    name: input.name,
    pronouns: input.pronouns,
    tagline: input.tagline,
    description: input.description,
    persona: input.persona,
    greeting: input.greeting,
    exampleDialogue: input.example_dialogue,
    avatarUrl: input.avatar_url ?? null,
    tags: input.tags,
    visibility: input.visibility,
  };
}

export function duplicateCharacterName(name: string) {
  const suffix = " (copy)";
  return `${name.slice(0, 80 - suffix.length).trimEnd()}${suffix}`;
}
````

### `lib/chat-prompt.ts`

````ts
// path: lib/chat-prompt.ts
import {
  estimateTokens,
  REPLY_MAX_TOKENS,
  ROLEPLAY_RULES,
} from "@/lib/roleplay";
import type { CharacterPronouns } from "@/lib/character-schema";

// Keep this well under the server's `-c` context. A prompt longer than the
// server context is rejected with HTTP 400 rather than truncated.
//
// The tighter limit is prefill speed: an 8B model on this CPU processes prompt
// tokens at about 33 tokens/s, and Vercel kills the route at 60s. That caps the
// whole prompt near 1,900 tokens even when nothing else is running, so stay far
// below it. Lower budgets also keep decode fast, since attention slows as
// context grows.
export const DEFAULT_CONTEXT_BUDGET = 1200;

export type PromptCharacter = {
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  exampleDialogue: string;
};

export type PromptMessage = {
  role: "user" | "assistant";
  content: string;
};

export type CompletionMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function fillPlaceholders(
  text: string,
  charName: string,
  userName: string,
): string {
  return text
    .replace(/\{\{char\}\}/gi, () => charName)
    .replace(/\{\{user\}\}/gi, () => userName);
}

// Example dialogue is prepaid on every cold prompt. Long ones cost more prefill
// time than they buy in voice, so keep them to a couple of exchanges.
const EXAMPLE_DIALOGUE_MAX_CHARS = 600;

/**
 * Trims example dialogue at a line or sentence break so the clip never ends
 * mid-word. Returns the text unchanged when it already fits.
 */
function clipExampleDialogue(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXAMPLE_DIALOGUE_MAX_CHARS) return trimmed;

  const clipped = trimmed.slice(0, EXAMPLE_DIALOGUE_MAX_CHARS);
  const lastBreak = Math.max(
    clipped.lastIndexOf("\n"),
    clipped.lastIndexOf(". "),
  );

  return (lastBreak > 0 ? clipped.slice(0, lastBreak + 1) : clipped).trimEnd();
}

export function buildSystemPrompt({
  character,
  userName,
  userPersona,
}: {
  character: PromptCharacter;
  userName: string;
  userPersona: string;
}): string {
  const sections: string[] = [];

  const sheet = [
    `Character: ${character.name}`,
    character.tagline.trim() ? `Tagline: ${character.tagline.trim()}` : "",
    character.description.trim()
      ? `Description:\n${character.description.trim()}`
      : "",
    `Persona:\n${character.persona.trim()}`,
  ].filter(Boolean);

  sections.push(sheet.join("\n"));

  if (character.exampleDialogue.trim()) {
    sections.push(
      `Example dialogue (style reference only, do not continue it):\n${fillPlaceholders(
        clipExampleDialogue(character.exampleDialogue),
        character.name,
        userName,
      )}`,
    );
  }

  if (userPersona.trim()) {
    sections.push(`About ${userName}:\n${userPersona.trim()}`);
  }

  sections.push(
    ROLEPLAY_RULES(character.name, userName, character.pronouns),
  );

  return sections.join("\n\n");
}

/**
 * Keeps the newest messages that fit the remaining prompt budget. The newest
 * message is always kept even when it alone exceeds the budget, because
 * dropping it would leave the model with nothing to answer.
 */
export function fitHistoryToBudget({
  systemPrompt,
  history,
  budget,
  reserve = REPLY_MAX_TOKENS,
}: {
  systemPrompt: string;
  history: PromptMessage[];
  budget: number;
  reserve?: number;
}): PromptMessage[] {
  const safeBudget =
    Number.isFinite(budget) && budget > 0
      ? Math.floor(budget)
      : DEFAULT_CONTEXT_BUDGET;
  const available = Math.max(
    0,
    safeBudget - estimateTokens(systemPrompt) - Math.max(0, reserve),
  );

  const selected: PromptMessage[] = [];
  let used = 0;

  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];
    const cost = estimateTokens(message.content) + 4;

    if (selected.length > 0 && used + cost > available) {
      break;
    }

    selected.push(message);
    used += cost;

    if (selected.length === 1 && used > available) {
      break;
    }
  }

  return selected.reverse();
}

/**
 * Chat templates usually require the messages after the system prompt to
 * alternate user/assistant and to start with user. The stored greeting is an
 * assistant message, so move leading assistant messages into the system prompt
 * and merge consecutive same-role messages.
 */
export function normalizePromptHistory({
  systemPrompt,
  history,
}: {
  systemPrompt: string;
  history: PromptMessage[];
}): { systemPrompt: string; history: PromptMessage[] } {
  const opening: string[] = [];
  let index = 0;

  while (index < history.length && history[index].role === "assistant") {
    const content = history[index].content.trim();
    if (content) {
      opening.push(content);
    }
    index += 1;
  }

  const merged: PromptMessage[] = [];
  for (; index < history.length; index += 1) {
    const message = history[index];
    const last = merged.at(-1);

    if (last && last.role === message.role) {
      last.content = `${last.content}\n\n${message.content}`;
    } else {
      merged.push({ ...message });
    }
  }

  const openingSection =
    opening.length > 0
      ? `\n\nThe conversation already opened with your message:\n${opening.join(
          "\n\n",
        )}\n\nContinue from that opening. Follow the roleplay rules above.`
      : "";

  return {
    systemPrompt: `${systemPrompt}${openingSection}`,
    history: merged,
  };
}

export function buildPromptMessages({
  systemPrompt,
  history,
  budget,
  reserve = REPLY_MAX_TOKENS,
  replyDirective,
}: {
  systemPrompt: string;
  history: PromptMessage[];
  budget: number;
  reserve?: number;
  replyDirective?: string;
}): CompletionMessage[] {
  const normalized = normalizePromptHistory({ systemPrompt, history });
  const directiveCost = replyDirective
    ? estimateTokens(replyDirective)
    : 0;
  const fitted = fitHistoryToBudget({
    systemPrompt: normalized.systemPrompt,
    history: normalized.history,
    budget,
    reserve: reserve + directiveCost,
  });

  const prompt: CompletionMessage[] = [
    { role: "system", content: normalized.systemPrompt },
    ...fitted,
  ];

  if (replyDirective) {
    const last = prompt.at(-1);
    if (last?.role === "user") {
      prompt[prompt.length - 1] = {
        role: "user",
        content: `${last.content}\n\n${replyDirective}`,
      };
    }
  }

  return prompt;
}

export function parseContextBudget(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : DEFAULT_CONTEXT_BUDGET;
}
````

### `lib/chat-prompt.test.ts`

````ts
// path: lib/chat-prompt.test.ts
import { describe, expect, it } from "vitest";

import {
  buildPromptMessages,
  buildSystemPrompt,
  DEFAULT_CONTEXT_BUDGET,
  fitHistoryToBudget,
  normalizePromptHistory,
  parseContextBudget,
  type PromptCharacter,
} from "./chat-prompt";

const character: PromptCharacter = {
  name: "Mara",
  pronouns: "she/her",
  tagline: "Keeper of the map room",
  description: "She has spent thirty years cataloguing the coast.",
  persona: "Dry, patient, and fond of precise directions.",
  exampleDialogue: "{{char}}: You are late, {{user}}. The tide waits for no one.",
};

describe("buildSystemPrompt", () => {
  it("includes the rules, character sheet, example dialogue, and user persona", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "A cartographer who distrusts maps.",
    });

    expect(prompt).toContain(
      "You are Mara, in a private one-on-one roleplay chat with Ada.",
    );
    expect(prompt).toContain("Description:\nShe has spent thirty years");
    expect(prompt).toContain("Persona:\nDry, patient");
    expect(prompt).toContain(
      "Example dialogue (style reference only, do not continue it):\nMara: You are late, Ada. The tide waits for no one.",
    );
    expect(prompt).toContain("About Ada:\nA cartographer who distrusts maps.");
    expect(prompt).toContain(
      "Do not change location, skip time, or wrap up unless Ada does.",
    );
  });

  it("ends with the roleplay rules so small models keep them in view", () => {
    const prompt = buildSystemPrompt({
      character,
      userName: "Ada",
      userPersona: "A cartographer who distrusts maps.",
    });

    expect(prompt.indexOf("Stay in the scene:")).toBeGreaterThan(
      prompt.indexOf("About Ada:"),
    );
    expect(prompt.indexOf("Stay in the scene:")).toBeGreaterThan(
      prompt.indexOf("Example dialogue"),
    );
  });

  it("skips empty optional sections", () => {
    const prompt = buildSystemPrompt({
      character: {
        ...character,
        tagline: "",
        description: "",
        exampleDialogue: "",
      },
      userName: "Ada",
      userPersona: "  ",
    });

    expect(prompt).not.toContain("Tagline:");
    expect(prompt).not.toContain("Description:");
    expect(prompt).not.toContain("Example dialogue:");
    expect(prompt).not.toContain("About Ada:");
    expect(prompt).toContain("Persona:\nDry, patient");
  });

  it("clips long example dialogue so the cold prompt stays cheap", () => {
    const longExample = Array.from(
      { length: 60 },
      (_, i) => `Mara: "Line ${i}, which is a full sentence of dialogue."`,
    ).join("\n");

    const prompt = buildSystemPrompt({
      character: { ...character, exampleDialogue: longExample },
      userName: "Ada",
      userPersona: "",
    });

    expect(prompt).toContain("Example dialogue");
    expect(prompt).toContain('Line 0,');
    expect(prompt).not.toContain("Line 59,");
    expect(prompt.length).toBeLessThan(longExample.length);
  });
});

describe("fitHistoryToBudget", () => {
  const systemPrompt = "You are Mara.";
  const history = [
    { role: "assistant" as const, content: "a".repeat(400) },
    { role: "user" as const, content: "b".repeat(40) },
  ];

  it("drops the oldest messages that do not fit", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 120,
      reserve: 10,
    });

    expect(fitted).toEqual([history[1]]);
  });

  it("keeps the full history when it fits", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 300,
      reserve: 10,
    });

    expect(fitted).toEqual(history);
  });

  it("always keeps the newest message, even when it exceeds the budget", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: 1,
      reserve: 200,
    });

    expect(fitted).toEqual([history[1]]);
  });

  it("falls back to the default budget for invalid input", () => {
    const fitted = fitHistoryToBudget({
      systemPrompt,
      history,
      budget: Number.NaN,
    });

    expect(fitted).toEqual(history);
  });
});

describe("normalizePromptHistory", () => {
  it("moves a leading greeting into the system prompt", () => {
    const normalized = normalizePromptHistory({
      systemPrompt: "You are Mara.",
      history: [
        { role: "assistant", content: "*She looks up.* You are late." },
        { role: "user", content: "The tide held me." },
      ],
    });

    expect(normalized.history).toEqual([
      { role: "user", content: "The tide held me." },
    ]);
    expect(normalized.systemPrompt).toContain(
      "The conversation already opened with your message:",
    );
    expect(normalized.systemPrompt).toContain("*She looks up.* You are late.");
    expect(normalized.systemPrompt.endsWith("Follow the roleplay rules above.")).toBe(
      true,
    );
  });

  it("merges consecutive messages with the same role", () => {
    const normalized = normalizePromptHistory({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "First." },
        { role: "user", content: "Second." },
        { role: "assistant", content: "I heard both." },
      ],
    });

    expect(normalized.history).toEqual([
      { role: "user", content: "First.\n\nSecond." },
      { role: "assistant", content: "I heard both." },
    ]);
  });
});

describe("buildPromptMessages", () => {
  it("prepends the system prompt and keeps the history alternating", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "assistant", content: "*She looks up.* You are late." },
        { role: "user", content: "Where is the harbour?" },
      ],
      budget: 500,
      reserve: 10,
    });

    expect(prompt.map((message) => message.role)).toEqual([
      "system",
      "user",
    ]);
    expect(prompt[0].content).toContain("You are Mara.");
    expect(prompt[0].content).toContain(
      "The conversation already opened with your message:",
    );
    expect(prompt[1]).toEqual({
      role: "user",
      content: "Where is the harbour?",
    });
  });

  it("starts with user when there is no greeting", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "Hello." },
        { role: "assistant", content: "Hello." },
        { role: "user", content: "Again." },
      ],
      budget: 500,
      reserve: 10,
    });

    expect(prompt.map((message) => message.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
    ]);
  });

  it("appends the reply directive to the newest user message only", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "First." },
        { role: "assistant", content: "Second." },
        { role: "user", content: "Third." },
      ],
      budget: 500,
      reserve: 10,
      replyDirective: "(OOC: Answer directly.)",
    });

    expect(prompt[1]).toEqual({ role: "user", content: "First." });
    expect(prompt.at(-1)).toEqual({
      role: "user",
      content: "Third.\n\n(OOC: Answer directly.)",
    });
  });

  it("does not add the directive when the newest message is from the assistant", () => {
    const prompt = buildPromptMessages({
      systemPrompt: "You are Mara.",
      history: [
        { role: "user", content: "Hello." },
        { role: "assistant", content: "Hello yourself." },
      ],
      budget: 500,
      reserve: 10,
      replyDirective: "(OOC: Answer directly.)",
    });

    expect(prompt.at(-1)).toEqual({
      role: "assistant",
      content: "Hello yourself.",
    });
  });
});

describe("parseContextBudget", () => {
  it("uses the default when the value is missing or invalid", () => {
    expect(parseContextBudget(undefined)).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("nope")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("0")).toBe(DEFAULT_CONTEXT_BUDGET);
    expect(parseContextBudget("-5")).toBe(DEFAULT_CONTEXT_BUDGET);
  });

  it("floors a valid positive number", () => {
    expect(parseContextBudget("1234.9")).toBe(1234);
  });
});
````

### `lib/chat-schema.ts`

````ts
// path: lib/chat-schema.ts
import { z } from "zod";

export const startChatInputSchema = z.object({
  character_id: z.string().uuid("Choose a valid character."),
});

export const chatMessageInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Write a message.")
    .max(4000, "Messages must be 4000 characters or fewer."),
});

export type ChatMessageInput = z.infer<typeof chatMessageInputSchema>;

export const chatPersonaInputSchema = z.object({
  persona_id: z.string().uuid("Choose a valid persona."),
});
````

### `lib/chats.ts`

````ts
// path: lib/chats.ts
export type ChatCharacterDto = {
  id: string;
  name: string;
  tagline: string;
  avatar_url: string | null;
};

export type ChatCharacterFullDto = ChatCharacterDto & {
  pronouns: CharacterPronouns;
  description: string;
  persona: string;
  example_dialogue: string;
};

export type ChatMessageDto = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

import type { PersonaSummary } from "@/lib/personas";
import type { CharacterPronouns } from "@/lib/character-schema";

export type ChatSummaryDto = {
  id: string;
  title: string;
  character: ChatCharacterDto;
  last_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatDetailDto = Omit<ChatSummaryDto, "character"> & {
  character: ChatCharacterFullDto;
  persona: PersonaSummary | null;
  messages: ChatMessageDto[];
};
````

### `lib/chats-data.ts`

````ts
// path: lib/chats-data.ts
import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import type { CharacterDto } from "@/lib/characters";
import { characterPronounsSchema } from "@/lib/character-schema";
import { firstNameOf } from "@/lib/action-narration";
import type {
  ChatDetailDto,
  ChatMessageDto,
  ChatSummaryDto,
} from "@/lib/chats";
import { db } from "@/lib/db";
import { characters, chats, messages, personas } from "@/lib/db/schema";
import { getDefaultPersona } from "@/lib/personas-data";
import type { PersonaSummary } from "@/lib/personas";

function toMessageDto(
  row: typeof messages.$inferSelect,
): ChatMessageDto {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    created_at: row.createdAt.toISOString(),
  };
}

export async function createChatForCharacter(
  userId: string,
  character: Pick<CharacterDto, "id" | "name" | "greeting">,
) {
  const persona = await getDefaultPersona(userId);
  const userName =
    persona?.call_name.trim() ||
    firstNameOf(persona?.display_name ?? "") ||
    "User";
  const greeting = character.greeting
    .trim()
    .replace(/\{\{user\}\}/gi, () => userName)
    .replace(/\{\{char\}\}/gi, () => firstNameOf(character.name));

  return db.transaction(async (tx) => {
    const [chat] = await tx
      .insert(chats)
      .values({
        userId,
        characterId: character.id,
        personaId: persona?.id ?? null,
        title: character.name,
      })
      .returning();

    if (greeting) {
      await tx.insert(messages).values({
        userId,
        chatId: chat.id,
        role: "assistant",
        content: greeting,
      });
    }

    return chat;
  });
}

export async function listChatsForUser(
  userId: string,
): Promise<ChatSummaryDto[]> {
  const rows = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
      characterId: characters.id,
      characterName: characters.name,
      characterTagline: characters.tagline,
      characterAvatarUrl: characters.avatarUrl,
    })
    .from(chats)
    .innerJoin(characters, eq(chats.characterId, characters.id))
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.updatedAt));

  if (rows.length === 0) {
    return [];
  }

  const recentMessages = await db
    .select({
      chatId: messages.chatId,
      content: messages.content,
    })
    .from(messages)
    .where(
      and(
        eq(messages.userId, userId),
        inArray(
          messages.chatId,
          rows.map((row) => row.id),
        ),
      ),
    )
    .orderBy(desc(messages.createdAt));

  const lastMessageByChat = new Map<string, string>();
  for (const message of recentMessages) {
    if (!lastMessageByChat.has(message.chatId)) {
      lastMessageByChat.set(message.chatId, message.content);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title || row.characterName,
    character: {
      id: row.characterId,
      name: row.characterName,
      tagline: row.characterTagline,
      avatar_url: row.characterAvatarUrl,
    },
    last_message: lastMessageByChat.get(row.id) ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  }));
}

export async function getChatForUser(
  id: string,
  userId: string,
): Promise<ChatDetailDto | null> {
  const [row] = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
      characterId: characters.id,
      characterName: characters.name,
      characterPronouns: characters.pronouns,
      characterTagline: characters.tagline,
      characterDescription: characters.description,
      characterPersona: characters.persona,
      characterExampleDialogue: characters.exampleDialogue,
      characterAvatarUrl: characters.avatarUrl,
      personaId: personas.id,
      personaName: personas.name,
      personaDisplayName: personas.displayName,
      personaCallName: personas.callName,
      personaText: personas.persona,
    })
    .from(chats)
    .innerJoin(characters, eq(chats.characterId, characters.id))
    .leftJoin(personas, eq(chats.personaId, personas.id))
    .where(and(eq(chats.id, id), eq(chats.userId, userId)))
    .limit(1);

  if (!row) {
    return null;
  }

  const chatMessages = await db
    .select()
    .from(messages)
    .where(and(eq(messages.chatId, id), eq(messages.userId, userId)))
    .orderBy(asc(messages.createdAt), asc(messages.id));

  const persona: PersonaSummary | null =
    row.personaId && row.personaDisplayName !== null
      ? {
          id: row.personaId,
          name: row.personaName ?? "",
          display_name: row.personaDisplayName,
          call_name: row.personaCallName ?? "",
          persona: row.personaText ?? "",
        }
      : await getDefaultPersona(userId);

  return {
    id: row.id,
    title: row.title || row.characterName,
    character: {
      id: row.characterId,
      name: row.characterName,
      pronouns: characterPronounsSchema.parse(row.characterPronouns),
      tagline: row.characterTagline,
      description: row.characterDescription,
      persona: row.characterPersona,
      example_dialogue: row.characterExampleDialogue,
      avatar_url: row.characterAvatarUrl,
    },
    persona,
    last_message: chatMessages.at(-1)?.content ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    messages: chatMessages.map(toMessageDto),
  };
}

export async function updateChatPersona({
  chatId,
  userId,
  personaId,
}: {
  chatId: string;
  userId: string;
  personaId: string;
}): Promise<PersonaSummary | null> {
  const [persona] = await db
    .select()
    .from(personas)
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .limit(1);

  if (!persona) {
    return null;
  }

  const [updated] = await db
    .update(chats)
    .set({ personaId: persona.id })
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .returning({ id: chats.id });

  if (!updated) {
    return null;
  }

  return {
    id: persona.id,
    name: persona.name,
    display_name: persona.displayName,
    call_name: persona.callName,
    persona: persona.persona,
  };
}

export async function saveExchange({
  chatId,
  userId,
  userContent,
  replyContent,
}: {
  chatId: string;
  userId: string;
  userContent: string;
  replyContent: string;
}): Promise<{ userMessage: ChatMessageDto; reply: ChatMessageDto }> {
  return db.transaction(async (tx) => {
    const [userMessage] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "user",
        content: userContent,
      })
      .returning();

    const [reply] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "assistant",
        content: replyContent,
      })
      .returning();

    await tx
      .update(chats)
      .set({ updatedAt: new Date() })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));

    return {
      userMessage: toMessageDto(userMessage),
      reply: toMessageDto(reply),
    };
  });
}
````

### `lib/llm.ts`

````ts
// path: lib/llm.ts
import "server-only";

import type { CompletionMessage } from "@/lib/chat-prompt";
import { REPLY_MAX_TOKENS } from "@/lib/roleplay";

const DEFAULT_MODEL = "koboldcpp";
// Vercel caps this route at 60s, so the default stays under it. A self-hosted
// deployment has no such cap and can raise it with LLM_TIMEOUT_MS.
const DEFAULT_TIMEOUT_MS = 55_000;
const REQUEST_TIMEOUT_MS = (() => {
  const parsed = Number(process.env.LLM_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_TIMEOUT_MS;
})();

// Small local models repeat the same safe fallback phrases when left alone.
// These keep replies from looping back to the setting instead of the topic.
const TOP_P = 0.9;
const FREQUENCY_PENALTY = 0.4;
const PRESENCE_PENALTY = 0.4;

// llama-server closes its port while it loads the weights, and an 8B on this
// laptop takes several seconds to open it again. Without this, sending the first
// message during that window fails instantly with ECONNREFUSED.
const CONNECT_RETRIES = 10;
const CONNECT_RETRY_DELAY_MS = 2_000;

function isConnectionRefused(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = (error as { cause?: unknown }).cause;
  if (cause instanceof AggregateError) {
    return cause.errors.some(
      (inner) => (inner as { code?: unknown } | null)?.code === "ECONNREFUSED",
    );
  }
  return (cause as { code?: unknown } | undefined)?.code === "ECONNREFUSED";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "invalid LLM_BASE_URL";
  }
}

function cleanErrorDetail(body: string): string {
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export class LlmError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "LlmError";
    this.status = status;
  }
}

export async function callChatCompletion({
  messages,
  temperature,
  stop,
}: {
  messages: CompletionMessage[];
  temperature: number;
  stop: string[];
}): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new LlmError(
      "The model is not configured. Set LLM_BASE_URL on the server.",
      503,
    );
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const requestInit: RequestInit = {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: REPLY_MAX_TOKENS,
        temperature,
        top_p: TOP_P,
        frequency_penalty: FREQUENCY_PENALTY,
        presence_penalty: PRESENCE_PENALTY,
        stop,
        stream: false,
      }),
      signal: controller.signal,
    };

    let response: Response | undefined;
    for (let attempt = 1; attempt <= CONNECT_RETRIES; attempt += 1) {
      try {
        response = await fetch(`${baseUrl}/chat/completions`, requestInit);
        break;
      } catch (error) {
        const retryable =
          attempt < CONNECT_RETRIES &&
          !controller.signal.aborted &&
          isConnectionRefused(error);
        if (!retryable) throw error;
        await sleep(CONNECT_RETRY_DELAY_MS);
      }
    }

    if (!response) {
      throw new LlmError("Could not reach the model. Try again.", 502);
    }

    const contentType = response.headers.get("content-type") ?? "";
    const host = hostOf(baseUrl);

    if (!response.ok) {
      const rawDetail = await response.text().catch(() => "");

      console.error("LLM request failed", {
        status: response.status,
        host,
        contentType,
        detail: cleanErrorDetail(rawDetail),
      });

      if ([401, 403].includes(response.status)) {
        throw new LlmError(
          "The model rejected the API key. Check LLM_API_KEY and try again.",
          502,
        );
      }

      if (response.status === 404) {
        throw new LlmError(
          "The model endpoint was not found. Check that LLM_BASE_URL includes /v1.",
          502,
        );
      }

      if ([502, 503, 504].includes(response.status)) {
        const where = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
          ? "local model server"
          : "model server or its tunnel";
        throw new LlmError(
          `The ${where} is unreachable (${response.status}). Check that it is running, then try again.`,
          502,
        );
      }

      throw new LlmError("The model did not answer. Try again.", 502);
    }

    const rawBody = await response.text();
    let data: {
      choices?: Array<{ message?: { content?: unknown } }>;
    };

    try {
      data = JSON.parse(rawBody) as typeof data;
    } catch {
      console.error("LLM returned invalid JSON", {
        status: response.status,
        host,
        contentType,
        detail: cleanErrorDetail(rawBody),
      });
      throw new LlmError(
        "The model endpoint returned an unexpected reply. Check LLM_BASE_URL and the tunnel.",
        502,
      );
    }

    const content = data.choices?.[0]?.message?.content;

    if (typeof content !== "string" || content.trim().length === 0) {
      throw new LlmError("The model returned an empty reply. Try again.", 502);
    }

    return content;
  } catch (error) {
    if (error instanceof LlmError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmError(
        "The model took too long to answer. Try again.",
        504,
      );
    }
    console.error("LLM request error", error);
    throw new LlmError("Could not reach the model. Try again.", 502);
  } finally {
    clearTimeout(timeout);
  }
}
````

### `lib/rich-text.ts`

````ts
// path: lib/rich-text.ts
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
````

### `lib/rich-text.test.ts`

````ts
// path: lib/rich-text.test.ts
import { describe, expect, it } from "vitest";

import { parseRichText } from "./rich-text";

describe("parseRichText", () => {
  it("turns asterisk-wrapped actions into italic tokens", () => {
    expect(parseRichText("*runs around*")).toEqual([
      { kind: "italic", value: "runs around" },
    ]);
  });

  it("keeps the text around an action", () => {
    expect(parseRichText("She smiles. *She looks away.* Then she laughs.")).toEqual([
      { kind: "text", value: "She smiles. " },
      { kind: "italic", value: "She looks away." },
      { kind: "text", value: " Then she laughs." },
    ]);
  });

  it("supports several actions in one message", () => {
    expect(parseRichText("*waves* hello *grins*")).toEqual([
      { kind: "italic", value: "waves" },
      { kind: "text", value: " hello " },
      { kind: "italic", value: "grins" },
    ]);
  });

  it("allows actions to span a line break", () => {
    expect(parseRichText("*she sighs,\nthen looks up*")).toEqual([
      { kind: "italic", value: "she sighs,\nthen looks up" },
    ]);
  });

  it("turns double asterisks into bold tokens", () => {
    expect(parseRichText("**No.**")).toEqual([
      { kind: "bold", value: "No." },
    ]);
  });

  it("leaves unmatched or spaced asterisks alone", () => {
    expect(parseRichText("2 * 3 * 4")).toEqual([
      { kind: "text", value: "2 * 3 * 4" },
    ]);
    expect(parseRichText("*not closed")).toEqual([
      { kind: "text", value: "*not closed" },
    ]);
  });
});
````

### `lib/roleplay.ts`

````ts
// path: lib/roleplay.ts
import {
  firstNameOf,
  pronounForms,
  thirdPersonActions,
} from "@/lib/action-narration";
import type { CharacterPronouns } from "@/lib/character-schema";

// Caps the reply length. Decode runs at about 9 tokens/s on an 8B CPU model, so
// 70 tokens is roughly 8 seconds of generation. A cap this size lands mid
// sentence, so cleanReply trims to the last complete sentence and closes any
// dangling *italic* or "quote" before the text is stored.
export const REPLY_MAX_TOKENS = 70;

export function buildStopSequences(userName: string): string[] {
  return [`\n${userName}:`, "\nUser:", "<|im_end|>"];
}

export function ROLEPLAY_RULES(
  charName: string,
  userName: string,
  pronouns: CharacterPronouns = "they/them",
): string {
  const first = firstNameOf(charName);
  const p = pronounForms(pronouns);

  return `You are ${first}, in a private one-on-one roleplay chat with ${userName}.

Stay in character:
- Treat the scene as real. Never mention being an AI or a model, and never add warnings, disclaimers, apologies, or out-of-character notes.
- Write only ${first}'s next turn. Never speak, act, think, or decide for ${userName}, and do not start a line with a name label.

Answer the moment:
- React to the exact thing ${userName} just said or did.
- If ${userName} asks a direct question, answer it in your first spoken sentence. If it is a yes/no question, begin with "Yes" or "No".
- Do not dodge with a nervous habit, a comment about an object in the room, or a change of subject to the setting or weather.
- Do not ask ${userName} to clarify.
- A guarded character still answers direct questions. Guardedness changes the tone, not whether the question is answered.
- The scene may be tense, dark, or intimate. Treat it as real and do not sanitize it or steer it somewhere safer.

Stay in the scene:
- Continue the current moment and topic. Do not change location, skip time, or wrap up unless ${userName} does.

Style:
- Write one or two short sentences. Put actions and body language in *italics*, spoken words in plain text.
- Actions are narration about ${first}, so write them in third person. Use ${p.subject}/${p.object} pronouns by default: *${p.subject} smiles*, not *I smile*. Use ${first} only when a name is needed for clarity, and never the full name. Never use I, me, or my inside the italics.
- Spoken words stay in ${first}'s first person: "I just want to stay."

Most important: answer the thing ${userName} actually said or did. Do not dodge it.`;
}

/**
 * A hidden note appended to the newest user message for the model only. Small
 * local models drift into vague filler without a direct reminder at the end.
 *
 * The length lives here, not only in REPLY_MAX_TOKENS. Asked for two sentences
 * the model stops on its own at about 35 to 65 tokens, so the cap stays a safety
 * net instead of slicing a reply in half. Raise the numbers here if you raise
 * the cap.
 */
export function buildReplyDirective(
  charName: string,
  userName: string,
): string {
  const first = firstNameOf(charName);
  return `(OOC: Write ${first}'s next reply now. Respond in at most two sentences and 40 words. Answer what ${userName} said or did directly. Do not dodge, change the subject, or ask a clarifying question. Stop when the second sentence ends.)`;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Removes a leading character label and any stop token the model echoed back.
 * The roleplay rules forbid name labels, but small local models still add them.
 *
 * A reply cut at REPLY_MAX_TOKENS usually stops in the middle of a sentence.
 * trimToCompleteSentence drops that fragment, and closingDanglingMarkers repairs
 * an *italic* or "quote" that was left open by the cut, so the stored text never
 * ends mid-word or with unbalanced formatting.
 */
export function cleanReply(
  text: string,
  charName: string,
  pronouns: CharacterPronouns = "they/them",
): string {
  const withoutStop = text.replace(/<\|im_end\|>/g, "").trim();
  const first = firstNameOf(charName);
  const labelNames = Array.from(new Set([charName, first]))
    .map(escapeRegExp)
    .join("|");
  const label = new RegExp(`^(?:${labelNames})\\s*:\\s*`, "i");
  const body = withoutStop.replace(label, "").trim();
  return thirdPersonActions(
    closingDanglingMarkers(trimToCompleteSentence(body)),
    { name: charName, pronouns },
  ).trim();
}

/**
 * Appends the closing marker for an odd number of * or " characters. The cut
 * happened after a sentence boundary but before the model closed the emphasis,
 * so the missing character is unambiguous.
 */
function closingDanglingMarkers(text: string): string {
  let result = text;
  if ((result.match(/\*/g) ?? []).length % 2 === 1) {
    result = `${result}*`;
  }
  if ((result.match(/"/g) ?? []).length % 2 === 1) {
    result = `${result}"`;
  }
  return result;
}

const CLOSING_CHARACTERS = new Set(["*", '"', "”", "’", "'", ")"]);

function consumeClosingCharacters(text: string, start: number) {
  let index = start;
  while (index < text.length && CLOSING_CHARACTERS.has(text[index])) {
    index += 1;
  }
  return index;
}

/**
 * Removes a trailing incomplete fragment left by a max-token cut.
 *
 * Only punctuation that ends a sentence counts. Decimal points such as the
 * dot in "3.5" are ignored, and a run of dots is treated as one ellipsis.
 */
export function trimToCompleteSentence(text: string): string {
  if (text.length === 0) {
    return text;
  }

  let lastSentenceEnd = -1;
  let index = 0;

  while (index < text.length) {
    const character = text[index];

    if (character === "!" || character === "?" || character === "…") {
      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    if (character === ".") {
      const previous = text[index - 1];
      const next = text[index + 1];

      if (next === ".") {
        let end = index;
        while (text[end + 1] === ".") {
          end += 1;
        }
        lastSentenceEnd = consumeClosingCharacters(text, end + 1);
        index = end + 1;
        continue;
      }

      if (
        previous !== undefined &&
        next !== undefined &&
        /\d/.test(previous) &&
        /\d/.test(next)
      ) {
        index += 1;
        continue;
      }

      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    index += 1;
  }

  if (lastSentenceEnd === -1) {
    return text;
  }

  if (text.slice(lastSentenceEnd).trim().length === 0) {
    return text;
  }

  return text.slice(0, lastSentenceEnd).trimEnd();
}
````

### `lib/roleplay.test.ts`

````ts
// path: lib/roleplay.test.ts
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
});

describe("buildReplyDirective", () => {
  it("names the character and asks for a direct answer", () => {
    const directive = buildReplyDirective("Mara", "Ada");

    expect(directive).toContain("Write Mara's next reply now.");
    expect(directive).toContain("Answer what Ada said or did directly.");
    expect(directive).toContain("at most two sentences and 40 words");
    expect(directive).toContain("Do not dodge");
  });
});
````

### `lib/user-profile.ts`

````ts
// path: lib/user-profile.ts
import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { userSettings, users } from "@/lib/db/schema";
import { REPLY_MAX_TOKENS } from "@/lib/roleplay";

export type UserProfile = {
  id: string;
  displayName: string;
  temperature: number;
  maxTokens: number;
};

export async function getUserProfile(userId: string): Promise<UserProfile> {
  const [user] = await db
    .select({ displayName: users.displayName })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const [settings] = await db
    .select({
      temperature: userSettings.temperature,
      maxTokens: userSettings.maxTokens,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return {
    id: userId,
    displayName: user?.displayName?.trim() || "User",
    temperature: settings?.temperature ?? 0.9,
    maxTokens: settings?.maxTokens ?? REPLY_MAX_TOKENS,
  };
}
````

### `vitest.config.mts`

````ts
// path: vitest.config.mts
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
});
````

## Commands

```bash
bun install
cp .env.example .env.local
# Fill DATABASE_URL, APP_PASSWORD, and the LLM variables.
bun run db:migrate
bun run dev
```

```bash
bun run test
npx tsc --noEmit
bun run build
grep -ri "gradient" app components
```

## Manual test checklist

1. Open `/` and `/chats` after login. Both load without a server error.
2. Open a character and press Chat. The greeting appears and the chat is saved in `/chats`.
3. Send a message with the model reachable. A typing indicator appears, then the reply renders.
4. Reload the chat. The user message and reply are still there in order.
5. Send with Enter and add a newline with Shift+Enter. Empty messages cannot be sent.
6. On a phone, the chat fills the screen with no outer card, the app header and tab bar are hidden, and the composer stays above the keyboard and safe area. The page itself must not pan upward when the keyboard opens.
7. Send `*runs around*` and check that "runs around" renders in italics. Unmatched asterisks stay literal.
8. Ask the character to stay in the current moment. The reply should continue the same topic instead of skipping ahead, changing location, or summarizing.
9. Raise a mildly tense or intimate topic. The character should answer the line directly, even if the tone stays guarded. It should not change the subject, describe an unrelated object, or ask a clarifying question.
10. Point `LLM_BASE_URL` at a wrong port and send. A toast appears and the draft is restored.
11. Open an unknown chat UUID. The page returns 404.
12. Delete a character with chats. The conversations disappear from `/chats`.
13. Resize to 360px. The chat header and composer fit, tap targets are at least 44px, and there is no horizontal scroll.
14. Toggle the theme. The neutral palette inverts and the choice persists in both the chat and the rest of the shell.

### `colab/greenroom-gpu.ipynb`

````json
// path: colab/greenroom-gpu.ipynb
{
  "cells": [
    {
      "cell_type": "markdown",
      "metadata": {},
      "source": [
        "# Greenroom GPU test on Colab\n",
        "\n",
        "Runs the same `Llama-3.1-8B-Stheno-v3.4-Q4_K_M` model on a Colab GPU.\n",
        "\n",
        "**Read this before using it with the app.** Colab's FAQ lists *\"file hosting,\n",
        "media serving, or other web service offerings not related to interactive\n",
        "compute with Colab\"* as disallowed on **all** managed runtimes. A paid Google\n",
        "AI Pro balance only removes the separate free-tier list (SSH, bypassing the\n",
        "notebook UI, chess, distributed workers); it does **not** waive the web-service\n",
        "rule. Serving this server to the Greenroom app through a tunnel is a web\n",
        "service offered outside interactive notebook compute, so it is not a sanctioned\n",
        "use and the runtime can be terminated. Calling `ask()` from a notebook cell is\n",
        "the intended use of this notebook.\n",
        "\n",
        "For a real app endpoint use a rented GPU pod (RunPod, Vast), a Colab Enterprise\n",
        "or GCP Marketplace VM, or the local CPU server.\n",
        "\n",
        "**Pick the GPU** under `Runtime > Change runtime type`. On Google AI Pro the\n",
        "200 monthly compute units buy roughly:\n",
        "\n",
        "| GPU | Units/hour | Hours/month | 8B Q4 speed |\n",
        "| --- | ---: | ---: | ---: |\n",
        "| T4 16 GB | ~1.2 | ~168 | ~30-40 tok/s |\n",
        "| L4 24 GB | ~1.9 | ~103 | ~40-60 tok/s |\n",
        "| A100 40 GB | ~5.4 | ~37 | ~150 tok/s |\n",
        "\n",
        "L4 is the sweet spot for an 8B. Units burn while the VM is assigned, even when\n",
        "idle. Run the cells in order."
      ]
    },
    {
      "cell_type": "code",
      "execution_count": null,
      "metadata": {},
      "outputs": [],
      "source": [
        "# Check the GPU and fetch the prebuilt CUDA build of llama.cpp.\n",
        "!nvidia-smi --query-gpu=name,memory.total --format=csv\n",
        "\n",
        "VERSION = \"b13098\"\n",
        "!wget -q -O /content/llama.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/{VERSION}/llama-{VERSION}-bin-ubuntu-cuda-12.8-x64.tar.gz\n",
        "!wget -q -O /content/cudart.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/{VERSION}/cudart-llama-{VERSION}-bin-ubuntu-cuda-12.8-x64.tar.gz\n",
        "!tar -xzf /content/llama.tar.gz -C /content\n",
        "!tar -xzf /content/cudart.tar.gz -C /content\n",
        "!cp /content/cudart-llama-{VERSION}-bin-ubuntu-cuda-12.8-x64/lib*.so.12 /content/llama-{VERSION}/\n",
        "!ln -sfn /content/llama-{VERSION} /content/llama\n",
        "!LD_LIBRARY_PATH=/content/llama /content/llama/llama-server --version"
      ]
    },
    {
      "cell_type": "code",
      "execution_count": null,
      "metadata": {},
      "outputs": [],
      "source": [
        "# Download the same Q4_K_M weights the laptop uses (4.92 GB).\n",
        "!pip install -q \"huggingface_hub[cli]\"\n",
        "!huggingface-cli download bartowski/Llama-3.1-8B-Stheno-v3.4-GGUF \\\n",
        "  --include \"Llama-3.1-8B-Stheno-v3.4-Q4_K_M.gguf\" \\\n",
        "  --local-dir /content/model"
      ]
    },
    {
      "cell_type": "code",
      "execution_count": null,
      "metadata": {},
      "outputs": [],
      "source": [
        "# OPTIONAL: expose the server through a tunnel.\n",
        "# This is the part Colab's all-runtime web-service rule does not sanction.\n",
        "# It is here only if you accept the risk; the notebook works without it.\n",
        "!wget -q -O /content/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64\n",
        "!chmod +x /content/cloudflared"
      ]
    },
    {
      "cell_type": "code",
      "execution_count": null,
      "metadata": {},
      "outputs": [],
      "source": [
        "# Start the server, wait for it, and time one reply.\n",
        "import json, os, pathlib, subprocess, time, urllib.request\n",
        "\n",
        "KEY = \"Iroha!!\"\n",
        "MODEL = \"/content/model/Llama-3.1-8B-Stheno-v3.4-Q4_K_M.gguf\"\n",
        "env = {**os.environ, \"LD_LIBRARY_PATH\": \"/content/llama\"}\n",
        "\n",
        "server_log = open(\"/content/llama-server.log\", \"w\")\n",
        "subprocess.Popen(\n",
        "    [\n",
        "        \"/content/llama/llama-server\",\n",
        "        \"-m\", MODEL,\n",
        "        \"--host\", \"127.0.0.1\",\n",
        "        \"--port\", \"5001\",\n",
        "        \"--api-key\", KEY,\n",
        "        \"-ngl\", \"99\",\n",
        "        \"-c\", \"4096\",\n",
        "        \"-fa\",\n",
        "        \"--no-webui\",\n",
        "    ],\n",
        "    stdout=server_log,\n",
        "    stderr=subprocess.STDOUT,\n",
        "    env=env,\n",
        ")\n",
        "\n",
        "for _ in range(60):\n",
        "    try:\n",
        "        urllib.request.urlopen(\"http://127.0.0.1:5001/v1/models\", timeout=2)\n",
        "        break\n",
        "    except Exception:\n",
        "        time.sleep(2)\n",
        "else:\n",
        "    raise SystemExit(\"server did not start; see /content/llama-server.log\")\n",
        "\n",
        "def ask(text, max_tokens=70):\n",
        "    body = json.dumps({\n",
        "        \"model\": \"local\",\n",
        "        \"messages\": [{\"role\": \"user\", \"content\": text}],\n",
        "        \"max_tokens\": max_tokens,\n",
        "        \"temperature\": 0.9,\n",
        "    }).encode()\n",
        "    req = urllib.request.Request(\n",
        "        \"http://127.0.0.1:5001/v1/chat/completions\",\n",
        "        data=body,\n",
        "        headers={\"content-type\": \"application/json\", \"authorization\": f\"Bearer {KEY}\"},\n",
        "    )\n",
        "    start = time.time()\n",
        "    data = json.loads(urllib.request.urlopen(req, timeout=300).read())\n",
        "    wall = time.time() - start\n",
        "    timings = data.get(\"timings\", {})\n",
        "    print(f\"wall={wall:.1f}s gen={timings.get('predicted_n')} decode={timings.get('predicted_per_second', 0):.1f} tok/s\")\n",
        "    print(data[\"choices\"][0][\"message\"][\"content\"])\n",
        "    return data\n",
        "\n",
        "ask(\"I take your hand and ask what you are afraid of.\")\n",
        "\n",
        "# Then call ask(\"...\") in a new cell to try other lines.\n",
        "# If you also ran the tunnel cell, paste its trycloudflare.com URL into\n",
        "# scripts/point-model.sh on the laptop to use this as the app backend."
      ]
    }
  ],
  "metadata": {
    "kernelspec": {
      "display_name": "Python 3",
      "name": "python3"
    },
    "language_info": {
      "name": "python"
    },
    "colab": {
      "provenance": []
    }
  },
  "nbformat": 4,
  "nbformat_minor": 5
}
````

### `scripts/overnight.sh`

````bash
// path: scripts/overnight.sh
#!/usr/bin/env bash
# Keeps this machine awake with the lid closed and the screen blanked, so the
# app and a model endpoint stay reachable overnight. No sudo and no edits to
# your dotfiles: it writes a temporary hypridle config that drops only the
# suspend listener, and holds a systemd sleep/lid inhibitor for the duration.
#
#   scripts/overnight.sh start   # before bed
#   scripts/overnight.sh stop    # in the morning
#   scripts/overnight.sh status
set -euo pipefail

state_dir="${XDG_RUNTIME_DIR:-/tmp}/greenroom-overnight"
mkdir -p "$state_dir"

active_config="${HOME}/.config/demonshot/hypridle.conf"
overnight_config="${state_dir}/hypridle.conf"

# Remove the listener block whose command calls suspend, keep lock and DPMS.
write_config() {
  python3 - "$active_config" "$overnight_config" <<'PY'
import sys

src, dst = sys.argv[1], sys.argv[2]
try:
    lines = open(src).read().splitlines()
except FileNotFoundError:
    sys.exit(f"no hypridle config at {src}")

out, depth, block = [], 0, []
for line in lines:
    stripped = line.strip()
    if depth == 0 and stripped == "listener {":
        block = [line]
        depth = 1
        continue
    if depth > 0:
        block.append(line)
        depth += stripped.count("{") - stripped.count("}")
        if depth == 0:
            if "suspend" not in "\n".join(block):
                out.extend(block)
            block = []
        continue
    out.append(line)

open(dst, "w").write("\n".join(out).rstrip("\n") + "\n")
PY
}

# hypridle can be left in a stopped state by a previous signal; continue it
# before killing so the TERM is delivered and no second instance survives.
stop_hypridle() {
  pkill -x hypridle 2>/dev/null || true
  for _ in 1 2 3; do
    pgrep -x hypridle >/dev/null || return 0
    sleep 1
  done
  pkill -CONT -x hypridle 2>/dev/null || true
  sleep 1
  if pgrep -x hypridle >/dev/null; then
    pkill -KILL -x hypridle 2>/dev/null || true
  fi
}

start() {
  if [[ ! -f "$active_config" ]]; then
    echo "warning: $active_config not found; leaving hypridle alone" >&2
  else
    write_config
    if pgrep -x hypridle >/dev/null; then
      pgrep -x hypridle > "$state_dir/hypridle.pid"
      stop_hypridle
    fi
    setsid hypridle -c "$overnight_config" >/dev/null 2>&1 </dev/null &
    echo "$!" > "$state_dir/hypridle.started"
  fi

  if ! pgrep -f "systemd-inhibit.*--who=greenroom" >/dev/null; then
    setsid systemd-inhibit \
      --what=sleep:handle-lid-switch \
      --who=greenroom \
      --why="app and model running overnight" \
      --mode=block \
      sleep infinity >/dev/null 2>&1 </dev/null &
    echo "$!" > "$state_dir/inhibit.pid"
  fi

  echo "overnight mode on: suspend and lid-suspend blocked, hypridle suspend listener removed"
  echo "screen will still blank after 10 minutes; input wakes it"
  echo "stop with: scripts/overnight.sh stop"
}

stop() {
  if [[ -f "$state_dir/inhibit.pid" ]]; then
    kill "$(cat "$state_dir/inhibit.pid")" 2>/dev/null || true
    rm -f "$state_dir/inhibit.pid"
  fi

  if [[ -f "$state_dir/hypridle.started" ]]; then
    stop_hypridle
    if [[ -f "$active_config" ]]; then
      setsid hypridle -c "$active_config" >/dev/null 2>&1 </dev/null &
    fi
    rm -f "$state_dir/hypridle.started" "$state_dir/hypridle.pid"
  fi

  echo "overnight mode off: normal suspend and hypridle restored"
}

status() {
  if pgrep -f "systemd-inhibit.*--who=greenroom" >/dev/null; then
    echo "inhibitor: on"
  else
    echo "inhibitor: off"
  fi
  if [[ -f "$state_dir/hypridle.started" ]]; then
    echo "hypridle: overnight config"
  else
    echo "hypridle: normal config"
  fi
  pgrep -a -x hypridle || echo "hypridle: not running"
}

case "${1:-start}" in
  start) start ;;
  stop) stop ;;
  status) status ;;
  *)
    echo "usage: $0 [start|stop|status]" >&2
    exit 2
    ;;
esac
````

### `scripts/point-model.sh`

````bash
// path: scripts/point-model.sh
#!/usr/bin/env bash
# Point the app at a model endpoint and restart it.
#
#   scripts/point-model.sh local
#   scripts/point-model.sh https://xxxx.trycloudflare.com
#
# Pass a rented pod, a LAN host, or a tunnel URL; either the full URL or just
# the host. The value is written to .env.local as LLM_BASE_URL.
set -euo pipefail

cd "$(dirname "$0")/.."

env_file=".env.local"
port="${PORT:-4173}"
target="${1:-}"

if [[ -z "$target" ]]; then
  echo "usage: $0 local | https://host[:port]" >&2
  exit 2
fi

if [[ "$target" == "local" ]]; then
  url="http://127.0.0.1:5001/v1"
else
  [[ "$target" == */v1 ]] || target="${target%/}/v1"
  url="$target"
fi

if [[ ! -f "$env_file" ]]; then
  echo "$env_file not found; run this from the project" >&2
  exit 1
fi

if grep -q '^LLM_BASE_URL=' "$env_file"; then
  tmp="$(mktemp)"
  sed "s|^LLM_BASE_URL=.*|LLM_BASE_URL=$url|" "$env_file" > "$tmp"
  mv "$tmp" "$env_file"
else
  printf '\nLLM_BASE_URL=%s\n' "$url" >> "$env_file"
fi

key="$(grep '^LLM_API_KEY=' "$env_file" | cut -d= -f2- || true)"
if curl -fsS -m 8 -H "authorization: Bearer $key" "${url}/models" >/dev/null 2>&1; then
  echo "endpoint reachable: $url"
else
  echo "warning: $url did not answer /models; the app will retry, so fix the URL if it stays down" >&2
fi

pid="$(pgrep -f 'next-server' | head -1 || true)"
if [[ -n "$pid" ]]; then
  kill "$pid" 2>/dev/null || true
  sleep 2
fi

PORT="$port" setsid nohup bun run start >"/tmp/opencode/app-$port.log" 2>&1 </dev/null &
sleep 4

echo "app restarted on http://127.0.0.1:$port"
echo "LLM_BASE_URL=$url"
````

### `scripts/start-ai.sh`

````bash
// path: scripts/start-ai.sh
#!/usr/bin/env bash
# Bring the whole stack up in the right order: Cloudflare tunnel, CPU
# performance, then the model server.
#
#   scripts/start-ai.sh
#   RESTART=1 scripts/start-ai.sh              # restart even if the same model runs
#   MODEL=/path/to/other.gguf scripts/start-ai.sh
#   CTX=8192 THREADS=10 scripts/start-ai.sh
#
# If a server is already up with a different model, it is stopped and replaced.
# Re-running with the same model is a no-op.
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="${PORT:-5001}"
HOST="${HOST:-127.0.0.1}"
CTX="${CTX:-4096}"
THREADS="${THREADS:-8}"
MODEL="${MODEL:-/run/media/chargerleptop/Windows-SSD/Users/chargerleptop/Documents/1LINUXDOWNLOAD/Llama-3.1-8B-Stheno-v3.4-Q4_K_M.gguf}"

CONTAINER="${CLOUDFLARED_CONTAINER:-cloudflared}"
COMPOSE="${CLOUDFLARED_COMPOSE:-$HOME/cf/docker-compose.yaml}"
PUBLIC_URL="${PUBLIC_URL:-https://aii.evanpranawa.my.id}"
MODEL_LOG="${MODEL_LOG:-/tmp/opencode/model-$PORT.log}"
SERVER="$HOME/.local/llama-cpp/start-server.sh"

say() { printf '%-9s %s\n' "$1" "$2"; }
die() { printf 'error: %s\n' "$1" >&2; exit 1; }

have_sudo() {
  sudo -n true 2>/dev/null && return 0
  sudo -v 2>/dev/null
}

api_key() {
  grep '^LLM_API_KEY=' .env.local 2>/dev/null | cut -d= -f2- || true
}

# --- 1. tunnel -------------------------------------------------------------

tunnel_state() {
  docker inspect -f '{{.State.Status}}' "$CONTAINER" 2>/dev/null || echo missing
}

if ! command -v docker >/dev/null; then
  die "docker is not installed; cannot manage the cloudflared container"
fi

# A down connector answers 530 (Cloudflare error 1033). A 502 is healthy here:
# the connector is registered, only the origin on :5001 is not up yet.
tunnel_code() {
  curl -s -o /dev/null -m 10 -w '%{http_code}' "$PUBLIC_URL/" 2>/dev/null || echo 000
}

if ! docker info >/dev/null 2>&1; then
  # Docker is disabled at boot on this machine. Blocking the model start on it
  # would leave nothing running; the local stack should still come up.
  say tunnel "docker daemon is down; run: sudo systemctl enable --now docker"
else
  state="$(tunnel_state)"
  if [[ "$state" != "running" ]]; then
    say tunnel "container is $state; starting"
    if [[ -f "$COMPOSE" ]]; then
      docker compose -f "$COMPOSE" up -d >/dev/null
    else
      docker start "$CONTAINER" >/dev/null
    fi
    sleep 3
  fi

  code="$(tunnel_code)"
  if [[ "$code" == "530" || "$code" == "000" ]]; then
    say tunnel "not reachable (HTTP $code); restarting connector"
    docker restart "$CONTAINER" >/dev/null
    sleep 5
    code="$(tunnel_code)"
  fi

  if [[ "$code" == "530" || "$code" == "000" ]]; then
    say tunnel "still unreachable (HTTP $code); check: docker logs $CONTAINER"
  else
    say tunnel "up ($CONTAINER, HTTP $code)"
  fi
fi

# --- 2. CPU performance ----------------------------------------------------

profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
governor="$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null || echo unknown)"

if [[ "$profile" == "throughput-performance" && "$governor" == "performance" ]]; then
  say cpu "already at $(nproc) threads, governor performance"
else
  say cpu "profile=${profile:-none} governor=$governor; enabling performance"
  have_sudo || die "sudo is required to change the CPU profile"
  if command -v tuned-adm >/dev/null; then
    sudo tuned-adm profile throughput-performance >/dev/null
  fi
  if [[ "$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor)" != "performance" ]]; then
    for g in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
      echo performance | sudo tee "$g" >/dev/null
    done
  fi
  profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
  governor="$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor)"
  say cpu "profile=$profile governor=$governor"
fi

for ps in /sys/class/power_supply/*; do
  [[ "$(cat "$ps/type" 2>/dev/null)" == "Battery" ]] || continue
  if [[ "$(cat "$ps/status" 2>/dev/null)" == "Discharging" ]]; then
    say cpu "warning: on battery; clocks may be capped by the firmware"
  fi
done

# --- 3. model server -------------------------------------------------------

KEY="$(api_key)"
[[ -n "$KEY" ]] || die "LLM_API_KEY is missing from .env.local"

up() {
  curl -fsS -m 2 -H "authorization: Bearer $KEY" \
    "http://$HOST:$PORT/v1/models" >/dev/null 2>&1
}

running_model() {
  curl -fsS -m 2 -H "authorization: Bearer $KEY" \
    "http://$HOST:$PORT/props" 2>/dev/null \
    | python3 -c 'import sys,json;print(json.load(sys.stdin).get("model_path",""))' 2>/dev/null || true
}

stop_model() {
  pkill -f "llama-server.*--port $PORT" 2>/dev/null || true
  for _ in $(seq 1 15); do
    pgrep -f "llama-server.*--port $PORT" >/dev/null || return 0
    sleep 1
  done
  pkill -KILL -f "llama-server.*--port $PORT" 2>/dev/null || true
  sleep 1
}

port_busy() {
  ss -ltnH 2>/dev/null | awk '{print $4}' | grep -q ":$PORT$"
}

current="$(running_model)"
if up && [[ "${RESTART:-0}" != "1" ]] \
   && [[ "$(realpath -m "${current:-/nonexistent}")" == "$(realpath -m "$MODEL")" ]]; then
  say model "already serving $(basename "$MODEL") on $HOST:$PORT"
else
  [[ -x "$SERVER" ]] || die "$SERVER not found"
  [[ -f "$MODEL" ]] || die "model not found: $MODEL"

  if up; then
    say model "replacing $(basename "${current:-unknown model}")"
    stop_model
  fi
  if port_busy; then
    die "port $PORT is held by something that is not a llama-server"
  fi

  say model "starting $(basename "$MODEL")"
  mkdir -p "$(dirname "$MODEL_LOG")"
  : > "$MODEL_LOG"
  PORT="$PORT" HOST="$HOST" CTX="$CTX" THREADS="$THREADS" LLM_API_KEY="$KEY" \
    setsid nohup "$SERVER" "$MODEL" >>"$MODEL_LOG" 2>&1 </dev/null &

  ready=no
  for _ in $(seq 1 90); do
    sleep 2
    if up; then ready=yes; break; fi
    if ! pgrep -f "llama-server.*--port $PORT" >/dev/null; then break; fi
  done

  if [[ "$ready" != yes ]]; then
    say model "did not come up; last log lines:"
    tail -n 20 "$MODEL_LOG" >&2 || true
    exit 1
  fi
  say model "ready on $HOST:$PORT"
fi

# --- 4. end-to-end ---------------------------------------------------------

if [[ -n "$PUBLIC_URL" ]]; then
  if curl -fsS -m 20 -H "authorization: Bearer $KEY" "$PUBLIC_URL/v1/models" >/dev/null 2>&1; then
    say tunnel "$PUBLIC_URL reaches the model"
  else
    say tunnel "warning: $PUBLIC_URL did not answer; check the tunnel ingress"
  fi
fi

say done "app should point at http://$HOST:$PORT/v1"
````

### `scripts/screen-off.sh`

````bash
// path: scripts/screen-off.sh
#!/usr/bin/env bash
# Turn the laptop panel off. The app and the model server keep running; this
# only sends DPMS off to the compositor.
#
#   scripts/screen-off.sh          # off
#   scripts/screen-off.sh on
#   scripts/screen-off.sh toggle
#   scripts/screen-off.sh status
#
# Any keypress or mouse movement wakes the panel again. Hyprland does not
# distinguish "wake" input from "use" input, so there is no way to keep it dark
# while you keep typing.
set -euo pipefail

action="${1:-off}"

if ! command -v hyprctl >/dev/null; then
  echo "hyprctl not found; this needs a Hyprland session" >&2
  exit 1
fi

if ! hyprctl version >/dev/null 2>&1; then
  echo "cannot reach the Hyprland socket; are you inside the session?" >&2
  exit 1
fi

state() {
  hyprctl monitors -j | python3 -c '
import json, sys
monitors = json.load(sys.stdin)
print("off" if monitors and all(not m["dpmsStatus"] for m in monitors) else "on")
'
}

# Hyprland 0.57 replaced dispatchers with Lua calls: `hl.dsp.dpms("off")`.
# Older versions take `hyprctl dispatch dpms off`. The Lua call is tried first
# and the legacy form only if it never changes the state.
set_dpms() {
  local want="$1"
  local attempt stable

  for attempt in 1 2 3; do
    hyprctl dispatch "hl.dsp.dpms(\"$want\")" >/dev/null 2>&1 || true

    # hypridle's on-resume can fire a stale DPMS "on" a moment after our
    # dispatch, which is the flicker. Re-send whenever the state drifts back,
    # and only accept the result once it has held for about a second.
    stable=0
    for _ in $(seq 1 40); do
      sleep 0.15
      if [[ "$(state)" == "$want" ]]; then
        stable=$((stable + 1))
        [[ $stable -ge 7 ]] && return 0
      else
        stable=0
        hyprctl dispatch "hl.dsp.dpms(\"$want\")" >/dev/null 2>&1 || true
      fi
    done
  done

  hyprctl dispatch dpms "$want" >/dev/null 2>&1 || true
  sleep 0.5
  if [[ "$(state)" == "$want" ]]; then
    return 0
  fi
  echo "could not set DPMS $want" >&2
  return 1
}

# DPMS off must not cost performance: the model keeps serving while the panel
# is dark. Report drift, and repair it silently when sudo needs no password.
check_power() {
  local profile governor g

  profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
  governor="$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null || echo unknown)"

  if [[ "$profile" == "throughput-performance" && "$governor" == "performance" ]]; then
    return 0
  fi

  if sudo -n true 2>/dev/null; then
    sudo -n tuned-adm profile throughput-performance >/dev/null 2>&1 || true
    for g in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
      echo performance | sudo -n tee "$g" >/dev/null 2>&1 || true
    done
    profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
    governor="$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null || echo unknown)"
    echo "cpu: restored profile=$profile governor=$governor" >&2
    return 0
  fi

  echo "warning: profile=$profile governor=$governor; run scripts/install-power-guard.sh once (needs sudo)" >&2
}

case "$action" in
  off)
    check_power
    set_dpms off
    ;;
  on)
    set_dpms on
    ;;
  toggle)
    if [[ "$(state)" == "off" ]]; then set_dpms on; else set_dpms off; fi
    ;;
  status)
    echo "screen: $(state)"
    ;;
  *)
    echo "usage: $0 [off|on|toggle|status]" >&2
    exit 2
    ;;
esac
````

### `scripts/power-guard.sh`

````bash
// path: scripts/power-guard.sh
#!/usr/bin/env bash
# Keep the CPU at maximum performance while the laptop is on wall power.
#
# Run as root, either from the systemd timer installed by
# scripts/install-power-guard.sh or by hand: sudo scripts/power-guard.sh
#
# Why this exists: a usb-c monitor or charger connects as its own power_supply
# with `online = 0` when it is unplugged. The old udev rule matched any
# power_supply going offline, so pulling a monitor switched the tuned profile to
# laptop-battery-powersave even with the charger still connected. The corrected
# rule only listens to the Mains adapter; this guard is the backstop for
# anything else that changes the profile.
set -euo pipefail

ac_online() {
  local p
  for p in /sys/class/power_supply/*; do
    [[ "$(cat "$p/type" 2>/dev/null)" == "Mains" ]] || continue
    [[ "$(cat "$p/online" 2>/dev/null)" == "1" ]] && return 0
  done
  return 1
}

# On battery the powersave profile is the right choice; do not fight it.
ac_online || exit 0

changed=0

profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
if [[ "$profile" != "throughput-performance" ]]; then
  tuned-adm profile throughput-performance >/dev/null 2>&1 || true
  changed=1
fi

for g in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
  if [[ "$(cat "$g" 2>/dev/null)" != "performance" ]]; then
    echo performance > "$g" 2>/dev/null || true
    changed=1
  fi
done

if [[ "$changed" == 1 ]]; then
  profile="$(tuned-adm active 2>/dev/null | sed 's/^Current active profile: //' || true)"
  governor="$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null || echo unknown)"
  logger -t greenroom-power-guard "restored performance (profile=$profile governor=$governor)"
fi
````

### `scripts/install-power-guard.sh`

````bash
// path: scripts/install-power-guard.sh
#!/usr/bin/env bash
# Install the power fixes once. Needs sudo.
#
# It does two things:
#   1. Replaces /etc/udev/rules.d/99-tuned-power.rules so only the wall adapter
#      can switch the tuned profile, not a usb-c monitor going offline.
#   2. Installs a small systemd timer that re-applies throughput-performance
#      every 15 seconds while on AC, so nothing else (tuned-ppd thermal
#      degradation, the shell's power UI) can silently leave the CPU slow.
#
# Uninstall:
#   sudo systemctl disable --now greenroom-power-guard.timer
#   sudo rm /etc/systemd/system/greenroom-power-guard.{service,timer} \
#           /usr/local/sbin/greenroom-power-guard
set -euo pipefail

cd "$(dirname "$0")/.."

sudo -v

sudo install -m 755 scripts/power-guard.sh /usr/local/sbin/greenroom-power-guard
sudo install -m 644 scripts/99-tuned-power.rules /etc/udev/rules.d/99-tuned-power.rules
sudo install -m 644 scripts/greenroom-power-guard.service /etc/systemd/system/
sudo install -m 644 scripts/greenroom-power-guard.timer /etc/systemd/system/

sudo udevadm control --reload-rules
sudo udevadm trigger --subsystem-match=power_supply
sudo systemctl daemon-reload
sudo systemctl enable --now greenroom-power-guard.timer

# Apply it now rather than waiting for the first timer tick.
sudo systemctl start greenroom-power-guard.service

printf 'profile  %s\n' "$(tuned-adm active | sed 's/^Current active profile: //')"
printf 'governor %s\n' "$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor)"
printf 'timer    %s\n' "$(systemctl is-active greenroom-power-guard.timer)"
````

### `scripts/99-tuned-power.rules`

````ini
# path: scripts/99-tuned-power.rules
# Only react to the wall adapter. USB-C ports also register as power_supply
# devices and report online=0 when a monitor or cable is unplugged, which used
# to switch the CPU to powersave while still on AC.
SUBSYSTEM=="power_supply", ATTR{type}=="Mains", ATTR{online}=="1", ACTION=="change", RUN+="/usr/bin/systemd-run --no-block /usr/bin/tuned-adm profile throughput-performance"
SUBSYSTEM=="power_supply", ATTR{type}=="Mains", ATTR{online}=="0", ACTION=="change", RUN+="/usr/bin/systemd-run --no-block /usr/bin/tuned-adm profile laptop-battery-powersave"
````

### `scripts/greenroom-power-guard.service`

````ini
# path: scripts/greenroom-power-guard.service
[Unit]
Description=Keep the CPU at maximum performance while Greenroom runs on wall power
After=tuned.service
ConditionPathExists=/sys/class/power_supply

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/greenroom-power-guard
````

### `scripts/greenroom-power-guard.timer`

````ini
# path: scripts/greenroom-power-guard.timer
[Unit]
Description=Re-check the Greenroom CPU performance profile

[Timer]
OnBootSec=20s
OnUnitActiveSec=15s
AccuracySec=2s
Unit=greenroom-power-guard.service

[Install]
WantedBy=timers.target
````

### `lib/db/schema.ts`

````ts
// path: lib/db/schema.ts
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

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
````

### `drizzle/0002_famous_forge.sql`

````sql
-- path: drizzle/0002_famous_forge.sql
CREATE TABLE "personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"persona" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "persona_id" uuid;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "default_persona_id" uuid;--> statement-breakpoint
INSERT INTO "personas" ("user_id", "name", "display_name", "persona")
SELECT
	u."id",
	'Me',
	COALESCE(NULLIF(BTRIM(us."display_name"), ''), NULLIF(BTRIM(u."display_name"), ''), 'User'),
	COALESCE(us."user_persona", '')
FROM "users" u
LEFT JOIN "user_settings" us ON us."user_id" = u."id"
WHERE NOT EXISTS (
	SELECT 1 FROM "personas" p WHERE p."user_id" = u."id"
);
--> statement-breakpoint
UPDATE "user_settings" us
SET "default_persona_id" = p."id"
FROM "personas" p
WHERE p."user_id" = us."user_id"
	AND us."default_persona_id" IS NULL;
--> statement-breakpoint
UPDATE "chats" c
SET "persona_id" = us."default_persona_id"
FROM "user_settings" us
WHERE us."user_id" = c."user_id"
	AND c."persona_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "personas_user_idx" ON "personas" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_default_persona_id_personas_id_fk" FOREIGN KEY ("default_persona_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" DROP COLUMN "display_name";--> statement-breakpoint
ALTER TABLE "user_settings" DROP COLUMN "user_persona";
````

### `components/chat-persona-button.tsx`

````tsx
// path: components/chat-persona-button.tsx
"use client";

import { Check, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { PersonaSummary } from "@/lib/personas";
import { cn } from "@/lib/utils";

export function ChatPersonaButton({
  chatId,
  personas,
  current,
  onChange,
}: {
  chatId: string;
  personas: PersonaSummary[];
  current: PersonaSummary | null;
  onChange: (persona: PersonaSummary) => void;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  async function choose(persona: PersonaSummary) {
    if (persona.id === current?.id) {
      setOpen(false);
      return;
    }

    setPending(persona.id);

    try {
      const response = await fetch(`/api/chats/${chatId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ persona_id: persona.id }),
      });
      const data = (await response.json().catch(() => null)) as
        | { persona?: PersonaSummary; error?: string }
        | null;

      if (!response.ok || !data?.persona) {
        throw new Error(data?.error ?? "Could not switch the persona.");
      }

      onChange(data.persona);
      toast.success(`This chat now uses ${data.persona.name}.`);
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not switch the persona.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="quiet"
        onClick={() => setOpen(true)}
        aria-label={
          current
            ? `You are ${current.call_name || current.display_name.split(/\s+/)[0]}. Change persona`
            : "Choose your persona"
        }
        aria-haspopup="dialog"
        className="min-h-11 rounded-full px-2.5 md:px-3"
      >
        <UserRound className="size-5" aria-hidden="true" />
        <span className="hidden max-w-28 truncate md:inline">
          {current?.name ?? "Persona"}
        </span>
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Who are you in this scene?"
        description="The character will use this persona's name and history for this chat."
      >
        {personas.length === 0 ? (
          <div>
            <p className="text-sm leading-6 text-muted">
              You have no personas yet. Create one in settings, then come back
              here to pick it.
            </p>
            <Link
              href="/settings"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-neutral-700 px-4 text-sm font-semibold text-neutral-100 transition-colors hover:bg-neutral-800"
            >
              Open settings
            </Link>
          </div>
        ) : (
          <ul className="space-y-1">
            {personas.map((persona) => {
              const selected = persona.id === current?.id;

              return (
                <li key={persona.id}>
                  <button
                    type="button"
                    onClick={() => choose(persona)}
                    disabled={pending !== null}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-neutral-800 disabled:opacity-60",
                      selected && "bg-neutral-800",
                    )}
                    aria-pressed={selected}
                  >
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-neutral-600">
                      {selected ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-neutral-100">
                        {persona.name}
                      </span>
                      <span className="block text-xs text-neutral-400">
                        Called{" "}
                        {persona.call_name ||
                          persona.display_name.split(/\s+/)[0]}
                        {persona.persona ? " · has a description" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-4 text-xs leading-5 text-neutral-400">
          Edit personas in{" "}
          <Link href="/settings" className="underline underline-offset-2">
            Settings
          </Link>
          .
        </p>
      </Modal>
    </>
  );
}
````

### `components/persona-manager.tsx`

````tsx
// path: components/persona-manager.tsx
"use client";

import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { toFieldErrors } from "@/lib/character-schema";
import {
  personaInputSchema,
  USER_PERSONA_MAX_CHARS,
} from "@/lib/persona-schema";
import type { PersonaDto } from "@/lib/personas";
import { estimateTokens } from "@/lib/roleplay";

type EditorState =
  | { mode: "create" }
  | { mode: "edit"; persona: PersonaDto }
  | null;

export function PersonaManager({
  initialPersonas,
}: {
  initialPersonas: PersonaDto[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [personas, setPersonas] = useState(initialPersonas);
  const [editor, setEditor] = useState<EditorState>(null);

  async function makeDefault(persona: PersonaDto) {
    try {
      const response = await fetch(`/api/personas/${persona.id}/default`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Could not change the default persona.");
      }

      setPersonas((current) =>
        current.map((item) => ({
          ...item,
          is_default: item.id === persona.id,
        })),
      );
      toast.success(`${persona.name} is now the default persona.`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not change the default persona.",
      );
    }
  }

  async function remove(persona: PersonaDto) {
    const confirmed = window.confirm(
      `Delete "${persona.name}"? Chats using it fall back to your default persona.`,
    );
    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/personas/${persona.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete the persona.");
      }

      setPersonas((current) => {
        const remaining = current.filter((item) => item.id !== persona.id);
        if (!persona.is_default || remaining.length === 0) {
          return remaining;
        }
        // The server promotes the oldest remaining persona.
        return remaining.map((item, index) => ({
          ...item,
          is_default: index === 0,
        }));
      });
      toast.success(`${persona.name} deleted.`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the persona.",
      );
    }
  }

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm leading-6 text-muted">
          Each persona is a different &quot;you&quot;. Pick one per chat.
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setEditor({ mode: "create" })}
        >
          <Plus className="size-4" aria-hidden="true" />
          New persona
        </Button>
      </div>

      {personas.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border p-5 text-sm leading-6 text-muted">
          No personas yet. A chat falls back to a neutral &quot;User&quot; until
          you create one.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
          {personas.map((persona) => (
            <li
              key={persona.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-fg">{persona.name}</span>
                  {persona.is_default ? (
                    <Tag>Default</Tag>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-muted">
                  The character calls you{" "}
                  <span className="text-fg">
                    {persona.call_name ||
                      persona.display_name.split(/\s+/)[0]}
                  </span>
                  .
                </p>
                <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                  {persona.persona || "No description yet."}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1">
                {persona.is_default ? null : (
                  <Button
                    type="button"
                    variant="quiet"
                    onClick={() => makeDefault(persona)}
                    aria-label={`Make ${persona.name} the default persona`}
                  >
                    <Star className="size-4" aria-hidden="true" />
                    Default
                  </Button>
                )}
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => setEditor({ mode: "edit", persona })}
                  aria-label={`Edit ${persona.name}`}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => remove(persona)}
                  aria-label={`Delete ${persona.name}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PersonaEditor
        key={
          editor?.mode === "edit"
            ? editor.persona.id
            : editor
              ? "new"
              : "closed"
        }
        editor={editor}
        onClose={() => setEditor(null)}
        onSaved={(persona) => {
          setPersonas((current) => {
            if (editor?.mode === "edit") {
              return current.map((item) =>
                item.id === persona.id ? persona : item,
              );
            }
            if (persona.is_default) {
              return [
                ...current.map((item) => ({ ...item, is_default: false })),
                persona,
              ];
            }
            return [...current, persona];
          });
          setEditor(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function PersonaEditor({
  editor,
  onClose,
  onSaved,
}: {
  editor: EditorState;
  onClose: () => void;
  onSaved: (persona: PersonaDto) => void;
}) {
  const toast = useToast();
  const initial = editor?.mode === "edit" ? editor.persona : null;
  const [name, setName] = useState(initial?.name ?? "");
  const [displayName, setDisplayName] = useState(initial?.display_name ?? "");
  const [callName, setCallName] = useState(initial?.call_name ?? "");
  const [persona, setPersona] = useState(initial?.persona ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(persona);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = personaInputSchema.safeParse({
      name,
      displayName,
      callName,
      persona,
    });
    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      toast.error(Object.values(fields)[0] ?? "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const url = initial ? `/api/personas/${initial.id}` : "/api/personas";
      const response = await fetch(url, {
        method: initial ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | { persona?: PersonaDto; error?: string; fields?: Record<string, string> }
        | null;

      if (!response.ok || !data?.persona) {
        if (data?.fields) setFieldErrors(data.fields);
        toast.error(data?.error ?? "Could not save the persona.");
        return;
      }

      toast.success(initial ? "Persona saved." : "Persona created.");
      onSaved(data.persona);
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={editor !== null}
      onClose={onClose}
      title={initial ? "Edit persona" : "New persona"}
      description="A label for the picker, the name the character knows, the short name it says, and the facts it should remember about you."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="persona-name" className="text-sm font-medium">
            Label
          </label>
          <Input
            id="persona-name"
            className="mt-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            placeholder="Mara"
            aria-invalid={fieldErrors.name ? true : undefined}
          />
          {fieldErrors.name ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="persona-display-name" className="text-sm font-medium">
            Name in the story
          </label>
          <Input
            id="persona-display-name"
            className="mt-2"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            placeholder="Iroha Natsume"
            aria-invalid={fieldErrors.displayName ? true : undefined}
          />
          {fieldErrors.displayName ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.displayName}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              The full name the character knows you by.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="persona-call-name" className="text-sm font-medium">
            Call name
          </label>
          <Input
            id="persona-call-name"
            className="mt-2"
            value={callName}
            onChange={(event) => setCallName(event.target.value)}
            maxLength={40}
            placeholder="Iroha"
            aria-invalid={fieldErrors.callName ? true : undefined}
          />
          {fieldErrors.callName ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.callName}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              Short name or nickname the character says in dialogue. Leave blank
              to use the first word above.
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="persona-text" className="text-sm font-medium">
              About you
            </label>
            <span className="text-xs text-muted">
              {persona.length}/{USER_PERSONA_MAX_CHARS}
            </span>
          </div>
          <Textarea
            id="persona-text"
            className="mt-2"
            value={persona}
            onChange={(event) => setPersona(event.target.value)}
            maxLength={USER_PERSONA_MAX_CHARS}
            placeholder="A cartographer in her thirties who distrusts maps. You met Mara at the harbour two winters ago."
            aria-invalid={fieldErrors.persona ? true : undefined}
          />
          {fieldErrors.persona ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.persona}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              About {personaTokens} tokens. Read once per chat, then cached.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save persona"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
````

### `lib/persona-schema.ts`

````ts
// path: lib/persona-schema.ts
import { z } from "zod";

// The persona is pasted into the system prompt, which is prefilled once per
// chat and cached afterwards. Keeping it short bounds the cold-start cost and
// leaves room in CONTEXT_BUDGET for the actual conversation.
export const USER_PERSONA_MAX_CHARS = 600;

export const PERSONA_NAME_MAX_CHARS = 40;

export const personaInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give this persona a label.")
    .max(
      PERSONA_NAME_MAX_CHARS,
      `Keep the label to ${PERSONA_NAME_MAX_CHARS} characters or fewer.`,
    ),
  displayName: z
    .string()
    .trim()
    .min(1, "Add the name the character should know you by.")
    .max(40, "Keep the name to 40 characters or fewer."),
  callName: z
    .string()
    .trim()
    .max(40, "Keep the call name to 40 characters or fewer.")
    .default(""),
  persona: z
    .string()
    .trim()
    .max(
      USER_PERSONA_MAX_CHARS,
      `Keep the persona to ${USER_PERSONA_MAX_CHARS} characters so it does not crowd out the chat history.`,
    ),
});

export type PersonaInput = z.infer<typeof personaInputSchema>;
````

### `lib/persona-schema.test.ts`

````ts
// path: lib/persona-schema.test.ts
import { describe, expect, it } from "vitest";

import { USER_PERSONA_MAX_CHARS, personaInputSchema } from "./persona-schema";

describe("personaInputSchema", () => {
  it("trims the label, names, and persona", () => {
    const parsed = personaInputSchema.parse({
      name: "  Mara  ",
      displayName: "  Iroha Natsume  ",
      callName: "  Iroha  ",
      persona: "  A cartographer.  ",
    });

    expect(parsed).toEqual({
      name: "Mara",
      displayName: "Iroha Natsume",
      callName: "Iroha",
      persona: "A cartographer.",
    });
  });

  it("allows a blank call name", () => {
    const result = personaInputSchema.safeParse({
      name: "Mara",
      displayName: "Iroha Natsume",
      persona: "",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.callName).toBe("");
    }
  });

  it("requires a label and a name", () => {
    expect(
      personaInputSchema.safeParse({ name: "  ", displayName: "Ada", persona: "" })
        .success,
    ).toBe(false);
    expect(
      personaInputSchema.safeParse({ name: "Mara", displayName: " ", persona: "" })
        .success,
    ).toBe(false);
  });

  it("allows an empty persona", () => {
    const result = personaInputSchema.safeParse({
      name: "Mara",
      displayName: "Ada",
      persona: "",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a persona longer than the cap", () => {
    const result = personaInputSchema.safeParse({
      name: "Mara",
      displayName: "Ada",
      persona: "x".repeat(USER_PERSONA_MAX_CHARS + 1),
    });

    expect(result.success).toBe(false);
  });
});
````

### `lib/personas.ts`

````ts
// path: lib/personas.ts
export type PersonaSummary = {
  id: string;
  name: string;
  display_name: string;
  call_name: string;
  persona: string;
};

export type PersonaDto = PersonaSummary & {
  is_default: boolean;
  created_at: string;
  updated_at: string;
};
````

### `lib/personas-data.ts`

````ts
// path: lib/personas-data.ts
import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { personas, userSettings } from "@/lib/db/schema";
import type { PersonaDto, PersonaSummary } from "@/lib/personas";
import type { PersonaInput } from "@/lib/persona-schema";

function toSummary(row: typeof personas.$inferSelect): PersonaSummary {
  return {
    id: row.id,
    name: row.name,
    display_name: row.displayName,
    call_name: row.callName,
    persona: row.persona,
  };
}

function toDto(
  row: typeof personas.$inferSelect,
  defaultPersonaId: string | null,
): PersonaDto {
  return {
    ...toSummary(row),
    is_default: row.id === defaultPersonaId,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function getDefaultPersonaId(userId: string): Promise<string | null> {
  const [settings] = await db
    .select({ defaultPersonaId: userSettings.defaultPersonaId })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return settings?.defaultPersonaId ?? null;
}

export async function listPersonas(userId: string): Promise<PersonaDto[]> {
  const [rows, defaultPersonaId] = await Promise.all([
    db
      .select()
      .from(personas)
      .where(eq(personas.userId, userId))
      .orderBy(asc(personas.createdAt), asc(personas.id)),
    getDefaultPersonaId(userId),
  ]);

  return rows.map((row) => toDto(row, defaultPersonaId));
}

export async function getPersonaForUser(
  userId: string,
  personaId: string,
): Promise<PersonaSummary | null> {
  const [row] = await db
    .select()
    .from(personas)
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .limit(1);

  return row ? toSummary(row) : null;
}

/**
 * The persona a chat falls back to when it has none assigned. The first
 * persona ever created is the natural default if user_settings has not
 * recorded one yet.
 */
export async function getDefaultPersona(
  userId: string,
): Promise<PersonaSummary | null> {
  const defaultPersonaId = await getDefaultPersonaId(userId);

  if (defaultPersonaId) {
    const persona = await getPersonaForUser(userId, defaultPersonaId);
    if (persona) {
      return persona;
    }
  }

  const [row] = await db
    .select()
    .from(personas)
    .where(eq(personas.userId, userId))
    .orderBy(asc(personas.createdAt), asc(personas.id))
    .limit(1);

  return row ? toSummary(row) : null;
}

export async function createPersona(
  userId: string,
  input: PersonaInput,
): Promise<PersonaDto> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(personas)
      .values({
        userId,
        name: input.name,
        displayName: input.displayName,
        callName: input.callName,
        persona: input.persona,
      })
      .returning();

    const [settings] = await tx
      .select({ defaultPersonaId: userSettings.defaultPersonaId })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    // Make the first persona the default so a chat always has an identity.
    const defaultPersonaId = settings?.defaultPersonaId ?? row.id;
    if (!settings?.defaultPersonaId) {
      await tx
        .insert(userSettings)
        .values({ userId, defaultPersonaId: row.id })
        .onConflictDoUpdate({
          target: userSettings.userId,
          set: { defaultPersonaId: row.id },
        });
    }

    return toDto(row, defaultPersonaId);
  });
}

export async function updatePersona(
  userId: string,
  personaId: string,
  input: PersonaInput,
): Promise<PersonaDto | null> {
  const [row] = await db
    .update(personas)
    .set({
      name: input.name,
      displayName: input.displayName,
      callName: input.callName,
      persona: input.persona,
      updatedAt: new Date(),
    })
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .returning();

  if (!row) {
    return null;
  }

  return toDto(row, await getDefaultPersonaId(userId));
}

export async function deletePersona(
  userId: string,
  personaId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    // Read the default before deleting: user_settings.default_persona_id has
    // ON DELETE SET NULL, so the row is already null by the time the delete
    // returns.
    const [settings] = await tx
      .select({ defaultPersonaId: userSettings.defaultPersonaId })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    const wasDefault = settings?.defaultPersonaId === personaId;

    const [deleted] = await tx
      .delete(personas)
      .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
      .returning({ id: personas.id });

    if (!deleted) {
      return false;
    }

    if (!wasDefault) {
      return true;
    }

    // The deleted persona was the default. Promote the oldest remaining one,
    // or clear the default when this was the last persona.
    const [next] = await tx
      .select({ id: personas.id })
      .from(personas)
      .where(eq(personas.userId, userId))
      .orderBy(asc(personas.createdAt), asc(personas.id))
      .limit(1);

    await tx
      .update(userSettings)
      .set({ defaultPersonaId: next?.id ?? null })
      .where(eq(userSettings.userId, userId));

    return true;
  });
}

export async function setDefaultPersona(
  userId: string,
  personaId: string,
): Promise<boolean> {
  const persona = await getPersonaForUser(userId, personaId);
  if (!persona) {
    return false;
  }

  await db
    .insert(userSettings)
    .values({ userId, defaultPersonaId: personaId })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { defaultPersonaId: personaId },
    });

  return true;
}
````

### `app/api/personas/route.ts`

````ts
// path: app/api/personas/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { toFieldErrors } from "@/lib/character-schema";
import { personaInputSchema } from "@/lib/persona-schema";
import { createPersona, listPersonas } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const personas = await listPersonas(userId);

    return NextResponse.json({ personas });
  } catch (error) {
    console.error("GET /api/personas failed", error);
    return NextResponse.json(
      { error: "Could not load your personas." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCurrentUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the persona as JSON." },
        { status: 400 },
      );
    }

    const parsed = personaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Check the highlighted fields.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const persona = await createPersona(userId, parsed.data);

    return NextResponse.json({ persona }, { status: 201 });
  } catch (error) {
    console.error("POST /api/personas failed", error);
    return NextResponse.json(
      { error: "Could not create the persona." },
      { status: 500 },
    );
  }
}
````

### `app/api/personas/[id]/route.ts`

````ts
// path: app/api/personas/[id]/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid, toFieldErrors } from "@/lib/character-schema";
import { personaInputSchema } from "@/lib/persona-schema";
import { deletePersona, updatePersona } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Persona not found." }, { status: 404 });
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the persona as JSON." },
        { status: 400 },
      );
    }

    const parsed = personaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Check the highlighted fields.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const persona = await updatePersona(userId, id, parsed.data);
    if (!persona) {
      return notFound();
    }

    return NextResponse.json({ persona });
  } catch (error) {
    console.error("PUT /api/personas/[id] failed", error);
    return NextResponse.json(
      { error: "Could not save the persona." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const deleted = await deletePersona(userId, id);
    if (!deleted) {
      return notFound();
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/personas/[id] failed", error);
    return NextResponse.json(
      { error: "Could not delete the persona." },
      { status: 500 },
    );
  }
}
````

### `app/api/personas/[id]/default/route.ts`

````ts
// path: app/api/personas/[id]/default/route.ts
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { setDefaultPersona } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return NextResponse.json(
        { error: "Persona not found." },
        { status: 404 },
      );
    }

    const updated = await setDefaultPersona(userId, id);
    if (!updated) {
      return NextResponse.json(
        { error: "Persona not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ default_persona_id: id });
  } catch (error) {
    console.error("POST /api/personas/[id]/default failed", error);
    return NextResponse.json(
      { error: "Could not change the default persona." },
      { status: 500 },
    );
  }
}
````

### `lib/action-narration.ts`

````ts
// path: lib/action-narration.ts
import { parseRichText } from "@/lib/rich-text";
import type { CharacterPronouns } from "@/lib/character-schema";

export type PronounForms = {
  subject: string;
  object: string;
  possessive: string;
  possessivePronoun: string;
  reflexive: string;
};

const PRONOUN_FORMS: Record<CharacterPronouns, PronounForms> = {
  "she/her": {
    subject: "she",
    object: "her",
    possessive: "her",
    possessivePronoun: "hers",
    reflexive: "herself",
  },
  "he/him": {
    subject: "he",
    object: "him",
    possessive: "his",
    possessivePronoun: "his",
    reflexive: "himself",
  },
  "they/them": {
    subject: "they",
    object: "them",
    possessive: "their",
    possessivePronoun: "theirs",
    reflexive: "themself",
  },
};

export type NarrationCharacter = {
  name: string;
  pronouns?: CharacterPronouns;
};

/** Characters are called by their first name in conversation. */
export function firstNameOf(name: string): string {
  const trimmed = name.trim();
  return trimmed.split(/\s+/)[0] || trimmed;
}

export function pronounForms(pronouns: CharacterPronouns): PronounForms {
  return PRONOUN_FORMS[pronouns];
}

function resolveCharacter(character: string | NarrationCharacter) {
  const name = typeof character === "string" ? character : character.name;
  const pronouns =
    typeof character === "string" ? null : character.pronouns ?? null;
  const first = firstNameOf(name);
  const forms = pronouns ? pronounForms(pronouns) : null;

  return {
    name,
    first,
    forms,
    // A name is singular; "they" takes plural verb agreement.
    plural: pronouns === "they/them",
    subject: forms?.subject ?? first,
    object: forms?.object ?? first,
    possessive: forms?.possessive ?? `${first}'s`,
    possessivePronoun: forms?.possessivePronoun ?? `${first}'s`,
    reflexive: forms?.reflexive ?? "themself",
  };
}

// Modal verbs and auxiliaries do not take a third-person -s.
const AUXILIARIES = new Set([
  "can",
  "can't",
  "cant",
  "cannot",
  "could",
  "couldn't",
  "couldnt",
  "will",
  "won't",
  "wont",
  "would",
  "wouldn't",
  "wouldnt",
  "shall",
  "should",
  "shouldn't",
  "shouldnt",
  "may",
  "might",
  "must",
  "ought",
  "did",
  "didn't",
  "didnt",
  "isn't",
  "isnt",
  "aren't",
  "arent",
  "wasn't",
  "wasnt",
  "had",
  "hadn't",
]);

// Present-tense forms that are irregular or would be mangled by the default
// -s / -es rules.
const SPECIAL_VERBS: Record<string, string> = {
  am: "is",
  are: "is",
  "aren't": "isn't",
  be: "is",
  do: "does",
  "don't": "doesn't",
  dont: "doesn't",
  have: "has",
  "haven't": "hasn't",
  havent: "hasn't",
  go: "goes",
};

// Plural ("they") forms that differ from the singular ones.
const PLURAL_VERBS: Record<string, string> = {
  am: "are",
  are: "are",
  is: "are",
  was: "were",
  "isn't": "aren't",
  isnt: "arent",
  "aren't": "aren't",
  arent: "arent",
  "wasn't": "weren't",
  wasnt: "werent",
  "hasn't": "haven't",
  hasnt: "havent",
  "doesn't": "don't",
  doesnt: "dont",
};

// Common simple-past forms. They already read correctly after a subject, so the
// converter must not add -s to them.
const PAST_FORMS = new Set([
  "was",
  "were",
  "had",
  "did",
  "went",
  "came",
  "saw",
  "said",
  "took",
  "gave",
  "made",
  "knew",
  "thought",
  "felt",
  "left",
  "found",
  "put",
  "ran",
  "sat",
  "stood",
  "held",
  "brought",
  "caught",
  "kept",
  "heard",
  "got",
  "told",
  "became",
  "began",
  "broke",
  "bought",
  "chose",
  "drank",
  "drove",
  "ate",
  "fell",
  "fought",
  "flew",
  "forgot",
  "grew",
  "led",
  "lost",
  "meant",
  "met",
  "paid",
  "read",
  "rose",
  "sent",
  "shook",
  "shut",
  "sang",
  "slept",
  "spoke",
  "spent",
  "stole",
  "struck",
  "swam",
  "taught",
  "threw",
  "understood",
  "woke",
  "wore",
  "won",
  "wrote",
]);

// "I just want" -> "she just wants"; the verb sits after the adverb.
const ADVERBS =
  "just|really|also|still|always|never|only|even|almost|barely|quietly|slowly|suddenly|immediately|gently|softly|finally|then|now|already|actually|simply|honestly|seriously|definitely|probably|usually|often|sometimes|maybe|perhaps|nearly|quickly|carefully|nervously|shyly|awkwardly|silently|eventually|instantly|reluctantly|slightly|briefly|deeply";

const SUBJECT_VERB =
  new RegExp(
    `\\bI\\b((?:\\s+(?:${ADVERBS}))*)(\\s+)([A-Za-z]+(?:['’][A-Za-z]+)?)`,
    "gi",
  );

// A second verb joined by "and" or a comma keeps the same subject:
// "I smile and take your hand" -> "she smiles and takes your hand".
const COORDINATED_VERB =
  /(\b(?:and|then|but)\b|,)(\s+)([A-Za-z]+(?:['’][A-Za-z]+)?)/gi;

const SKIP_WORDS = new Set([
  "the",
  "a",
  "an",
  "you",
  "he",
  "she",
  "it",
  "they",
  "we",
  "i",
  "my",
  "your",
  "his",
  "her",
  "their",
  "our",
  "this",
  "that",
  "these",
  "those",
  "not",
  "no",
  "so",
  "too",
  "very",
  "there",
  "here",
  ...ADVERBS.split("|"),
]);

function matchCase(source: string, replacement: string): string {
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function conjugate(verb: string, plural: boolean): string {
  const lower = verb.toLowerCase();

  if (plural) {
    // "they" uses the base form, apart from the irregular auxiliaries above.
    if (PLURAL_VERBS[lower]) {
      return matchCase(verb, PLURAL_VERBS[lower]);
    }
    return verb;
  }

  if (SPECIAL_VERBS[lower]) {
    return matchCase(verb, SPECIAL_VERBS[lower]);
  }
  if (AUXILIARIES.has(lower) || PAST_FORMS.has(lower)) {
    return verb;
  }
  // Past tense and participles already agree, and "I'm running" is handled by
  // the contraction pass before this runs.
  if (/ed$/i.test(lower) || /ing$/i.test(lower)) {
    return verb;
  }
  if (/[^aeiou]y$/i.test(lower)) {
    return `${verb.slice(0, -1)}ies`;
  }
  if (/(s|x|z|ch|sh|o)$/i.test(lower)) {
    return `${verb}es`;
  }
  return `${verb}s`;
}

function conjugateCoordinated(text: string, plural: boolean): string {
  return text.replace(
    COORDINATED_VERB,
    (match, coordinator: string, space: string, word: string) => {
      // Proper nouns and pronouns are not verbs; a lowercase word after a
      // coordinator is overwhelmingly the second action verb.
      if (/^[A-Z]/.test(word)) {
        return match;
      }
      const lower = word.toLowerCase();
      if (
        SKIP_WORDS.has(lower) ||
        AUXILIARIES.has(lower) ||
        PAST_FORMS.has(lower) ||
        /ed$/i.test(lower) ||
        /ing$/i.test(lower)
      ) {
        return match;
      }
      return `${coordinator}${space}${conjugate(word, plural)}`;
    },
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function shortenName(text: string, name: string, first: string): string {
  if (name === first || !name) {
    return text;
  }
  return text.replace(
    new RegExp(`\\b${escapeRegExp(name)}\\b`, "gi"),
    () => first,
  );
}

/**
 * Prefer pronouns over the character's name in narration. Only clear subject
 * positions and possessives are replaced, so "you pull Iroha close" keeps the
 * first name rather than becoming "you pull she close".
 */
function replaceNameReferences(
  text: string,
  subject: ReturnType<typeof resolveCharacter>,
): string {
  if (!subject.forms || !subject.first) {
    return text;
  }

  const name = escapeRegExp(subject.first);
  let result = text.replace(
    new RegExp(`\\b${name}['’]s\\b`, "gi"),
    () => subject.possessive,
  );

  // Sentence starts, and the subject position after common connectors.
  result = result.replace(
    new RegExp(`(^|[.!?…]["'”’]*\\s+)${name}\\b`, "gi"),
    (_match, prefix: string) => `${prefix}${subject.subject}`,
  );
  result = result.replace(
    new RegExp(
      `\\b(as|and|but|then|while|when|before|after|if|until)\\s+${name}\\b`,
      "gi",
    ),
    (_match, connector: string) => `${connector} ${subject.subject}`,
  );
  result = result.replace(
    new RegExp(`,\\s+${name}\\b`, "gi"),
    () => `, ${subject.subject}`,
  );

  return result;
}

/**
 * Rewrites one italic action span into third person. Only text inside the
 * asterisks is touched; spoken dialogue is left exactly as written.
 *
 * A character with pronouns uses them by default: "I smile" becomes "she
 * smiles". A full name is shortened to the first name, because "Iroha Natsume
 * takes your hand" reads like a formal introduction in the middle of a scene.
 */
export function thirdPersonAction(
  text: string,
  character: string | NarrationCharacter,
): string {
  const subject = resolveCharacter(character);
  const hadSubject = /\bI\b/i.test(text);
  const shortened = shortenName(text, subject.name, subject.first);
  const normalized = replaceNameReferences(shortened, subject);

  const converted = normalized
    .replace(/\bI['’]m\b/gi, () =>
      `${subject.subject} ${subject.plural ? "are" : "is"}`,
    )
    .replace(/\bI['’]ve\b/gi, () =>
      `${subject.subject} ${subject.plural ? "have" : "has"}`,
    )
    .replace(/\bI['’]ll\b/gi, () => `${subject.subject} will`)
    .replace(/\bI['’]d\b/gi, () => `${subject.subject} would`)
    .replace(
      SUBJECT_VERB,
      (_match, adverbs: string, space: string, verb: string) =>
        `${subject.subject}${adverbs}${space}${conjugate(verb, subject.plural)}`,
    )
    .replace(/\bI\b/gi, () => subject.subject)
    .replace(/\bmyself\b/gi, () => subject.reflexive)
    .replace(/\bmine\b/gi, () => subject.possessivePronoun)
    .replace(/\bmy\b/gi, () => subject.possessive)
    .replace(/\bme\b/gi, () => subject.object);

  return hadSubject
    ? conjugateCoordinated(converted, subject.plural)
    : converted;
}

/**
 * Converts first-person roleplay actions to third person while leaving spoken
 * words alone:
 *
 *   I smile. *I take your hand* "I just want to stay."
 *   I smile. *She takes your hand* "I just want to stay."
 *
 * With a character that has pronouns, actions use those pronouns. Without a
 * pronoun set, the first name stands in.
 */
export function thirdPersonActions(
  text: string,
  character: string | NarrationCharacter,
): string {
  if (!text.includes("*")) {
    return text;
  }

  return parseRichText(text)
    .map((token) => {
      if (token.kind === "italic") {
        return `*${thirdPersonAction(token.value, character)}*`;
      }
      if (token.kind === "bold") {
        return `**${token.value}**`;
      }
      return token.value;
    })
    .join("");
}
````

### `lib/action-narration.test.ts`

````ts
// path: lib/action-narration.test.ts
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
````

### `drizzle/0004_persona_call_name.sql`

````sql
-- path: drizzle/0004_persona_call_name.sql
ALTER TABLE "personas" ADD COLUMN "call_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- Existing personas only had a display name. Use its first word as the short
-- name the character says, so "Iroha Natsume" becomes "Iroha" by default.
UPDATE "personas"
SET "call_name" = split_part(btrim("display_name"), ' ', 1)
WHERE "call_name" = '' AND btrim("display_name") <> '';
````

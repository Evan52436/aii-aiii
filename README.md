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
  send, streamed reply text as it is generated, and *italic* rendering for
  roleplay actions
- Server-side prompt assembly with roleplay rules, character sheet, example
  dialogue, user persona, and a token budget that drops the oldest messages
- Stop sequences, reply cleanup, and OpenAI-compatible chat calls that stream
  tokens to the browser and run a stricter repeat check on the finished text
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
| `CONTEXT_BUDGET` | Prompt token budget, default `2400`. The system prompt takes about 1,000 tokens on its own, so a much smaller budget leaves no room for history. Must stay below the model server's per-slot context and small enough to prefill inside the request timeout |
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

### What the chat remembers

`chats.memory` holds a compact note that rides on the newest user message, not
in the system prompt, so the cached prefix stays valid. After every exchange an
`after()` callback asks the model for a fresh scene note (place, positions,
clothing, restraints, props, mood, whether the moment ended) and stores it. The
call runs after the reply is sent, so it never delays the user, but it is a
second model request per turn. The note is the reason a finished scene does not
restart from nothing when the history window has moved past it. A short recap
of the user's own recent actions rides along with it, and long-pressed messages
can be pinned as durable details.

A small model copies the phrasing in front of it, so three near-identical
replies in the window become a loop. Prompt assembly drops older copies of a
repeated assistant line before the request is sent, the app retries a reply
that reuses a phrase from the last few turns, and the model server runs DRY
sampling (`--dry-multiplier` in `~/.local/llama-cpp/start-server.sh`) to
penalize repeated token sequences. A turn that is only a reaction ("*gulp*")
gets a directive that pushes a new beat instead of echoing the pose.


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
  -np 2 \
  -nr \
  --cache-reuse 256 \
  --no-webui
```

- `-c` is the total context split across slots. Each slot must hold
  `CONTEXT_BUDGET` plus `REPLY_MAX_TOKENS`; a longer prompt returns HTTP 400
  because llama-server does not truncate it. `8192` with `-np 2` gives 4096 per
  slot, which fits a 2400-token budget and a 100-token reply. Each extra 4096 of
  context costs about 1 GiB of KV cache on an 8B.
- The second slot lets the background scene summary run while the next reply is
  already generating, instead of queuing behind it.
- `-nr` disables weight repacking. Repacking copies the quantized weights into a
  faster layout, which is 3.2 GiB of anonymous memory for an 8B Q4. That pushed
  the server to 8.7 GiB, the kernel evicted the mmap'd weights, and decode fell
  from ~7 to ~2.5 tokens/s. Without it the server sits at about 5.4 GiB.
- `-fa on` works on this build and is slightly faster than off at 2k context.
- `--cache-reuse 256` matters more than any sampler. The app drops the oldest
  messages when the history reaches `CONTEXT_BUDGET`, so the prompt starts with
  a different message every turn and a plain prefix cache misses. This flag
  reuses the shared suffix by shifting the KV cache.
- The memory note and the reply directive ride on the newest user turn, so only
  the fresh tail is pre-filled each turn: the new message, the directive, and
  the memory block, about 260 tokens. That is roughly 7 s before the first
  streamed word. Keep the directive short; it is re-read on every message.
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
  function. That caps the entire prompt near 1,800 tokens, so a cold prompt
  (after a restart or a rules edit) can take 25 s or more. Warm turns re-prefill
  only the tail. A hosted deployment on a 60 s cap should keep
  `CONTEXT_BUDGET` near `1200`; the self-hosted default is `2400`, because the
  system prompt alone takes about 1,000 tokens and a smaller budget leaves no
  history at all.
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

1. **CPU.** Switches `tuned` to `throughput-performance` and the cpufreq
   governor to `performance` if either slipped. Needs sudo only when it changes
   something, and warns if the laptop is on battery.
2. **Model.** Starts `~/.local/llama-cpp/start-server.sh` with Stheno unless the
   same model is already answering on `127.0.0.1:5001`. A different model is
   stopped and replaced, so switching between Stheno and the 4B is one command.
3. **Web.** Starts the production app on the Tailscale address, so it is
   reachable from your tailnet but not from the LAN or the internet. It builds
   first if `.next/BUILD_ID` is missing, and leaves a healthy app alone unless
   `RESTART_WEB=1` is set.

There is no Docker container and no public tunnel in this path. The app calls
the model directly over `127.0.0.1:5001`; only the web port is exposed, and only
on the Tailscale interface.

`PORT`, `HOST`, `CTX`, `THREADS`, `MODEL`, `RESTART`, `WEB_PORT`, `WEB_HOST`,
`RESTART_WEB`, `MODEL_LOG` and `WEB_LOG` are environment overrides.

## Turning the screen off without stopping the server

```bash
scripts/screen-off.sh          # panel off
scripts/screen-off.sh on       # or just press a key
scripts/screen-off.sh status
```

This is DPMS only: the model server and the web app keep running.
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

#!/usr/bin/env bash
# Bring the local stack up in order: CPU performance, the model server, then
# the web app. Nothing here needs Docker or a public tunnel.
#
#   scripts/start-ai.sh
#   RESTART=1 scripts/start-ai.sh              # restart even if the same model runs
#   RESTART_WEB=1 scripts/start-ai.sh          # restart the web app too
#   MODEL=/path/to/other.gguf scripts/start-ai.sh
#   CTX=8192 THREADS=10 scripts/start-ai.sh
#   WEB_HOST=127.0.0.1 WEB_PORT=4173 scripts/start-ai.sh
#
# The model stays on 127.0.0.1, so only this machine can call it. The web app
# binds to the Tailscale address by default, so it is reachable from your
# tailnet but not from the LAN or the internet. If Tailscale is down it falls
# back to 127.0.0.1.
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="${PORT:-5001}"
HOST="${HOST:-127.0.0.1}"
# Two slots let the background scene summary run while the next reply is
# already generating. Each slot gets 4096, so the server context is 8192; on an
# 8B that is about 1.4 GiB more KV cache than a single slot.
CTX="${CTX:-8192}"
NP="${NP:-2}"
THREADS="${THREADS:-8}"
MODEL="${MODEL:-/run/media/chargerleptop/Windows-SSD/Users/chargerleptop/Documents/1LINUXDOWNLOAD/Llama-3.1-8B-Stheno-v3.4-Q4_K_M.gguf}"

WEB_PORT="${WEB_PORT:-4173}"
WEB_HOST="${WEB_HOST:-$(tailscale ip -4 2>/dev/null | head -n 1 || true)}"
[[ -n "$WEB_HOST" ]] || WEB_HOST="127.0.0.1"

MODEL_LOG="${MODEL_LOG:-/tmp/opencode/model-$PORT.log}"
WEB_LOG="${WEB_LOG:-/tmp/opencode/web-$WEB_PORT.log}"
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

# --- 1. CPU performance ----------------------------------------------------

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

# --- 2. model server -------------------------------------------------------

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
  PORT="$PORT" HOST="$HOST" CTX="$CTX" NP="$NP" THREADS="$THREADS" LLM_API_KEY="$KEY" \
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

# --- 3. web app ------------------------------------------------------------

web_up() {
  curl -fsS -m 2 -o /dev/null "http://$WEB_HOST:$WEB_PORT/login"
}

if web_up && [[ "${RESTART_WEB:-0}" != "1" ]]; then
  say web "already serving on $WEB_HOST:$WEB_PORT"
else
  pkill -f "next-server" 2>/dev/null || true
  sleep 2

  if [[ ! -f .next/BUILD_ID ]]; then
    say build "no production build; running bun run build"
    bun run build
  fi

  mkdir -p "$(dirname "$WEB_LOG")"
  : > "$WEB_LOG"
  say web "starting on $WEB_HOST:$WEB_PORT"
  PORT="$WEB_PORT" setsid nohup bun run start -- -H "$WEB_HOST" -p "$WEB_PORT" \
    >>"$WEB_LOG" 2>&1 </dev/null &

  ready=no
  for _ in $(seq 1 30); do
    sleep 1
    if web_up; then ready=yes; break; fi
    if ! pgrep -f "next-server" >/dev/null; then break; fi
  done

  if [[ "$ready" != yes ]]; then
    say web "did not come up; last log lines:"
    tail -n 20 "$WEB_LOG" >&2 || true
    exit 1
  fi
  say web "ready on $WEB_HOST:$WEB_PORT"
fi

# --- 4. summary ------------------------------------------------------------

say model "http://$HOST:$PORT/v1 (this machine only)"
say web "http://$WEB_HOST:$WEB_PORT (tailnet only)"
say done "local stack up; no Docker or tunnel needed"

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

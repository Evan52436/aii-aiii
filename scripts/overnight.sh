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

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
# Older versions take `hyprctl dispatch dpms off`, so fall back to it when the
# first form does not change the state.
set_dpms() {
  local want="$1"
  hyprctl dispatch "hl.dsp.dpms(\"$want\")" >/dev/null 2>&1 || true
  sleep 0.5
  if [[ "$(state)" != "$want" ]]; then
    hyprctl dispatch dpms "$want" >/dev/null 2>&1 || true
    sleep 0.5
  fi
  if [[ "$(state)" != "$want" ]]; then
    echo "could not set DPMS $want" >&2
    exit 1
  fi
}

case "$action" in
  off) set_dpms off ;;
  on) set_dpms on ;;
  toggle)
    if [[ "$(state)" == "off" ]]; then set_dpms on; else set_dpms off; fi
    ;;
  status)
    echo "screen: $(state)"
    exit 0
    ;;
  *)
    echo "usage: $0 [off|on|toggle|status]" >&2
    exit 2
    ;;
esac

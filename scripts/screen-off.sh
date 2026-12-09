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

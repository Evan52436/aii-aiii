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

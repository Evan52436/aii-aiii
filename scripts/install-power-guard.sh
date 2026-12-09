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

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
web_host="${WEB_HOST:-$(tailscale ip -4 2>/dev/null | head -n 1 || true)}"
[[ -n "$web_host" ]] || web_host="127.0.0.1"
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

PORT="$port" setsid nohup bun run start -- -H "$web_host" -p "$port" >"/tmp/opencode/app-$port.log" 2>&1 </dev/null &
sleep 4

echo "app restarted on http://$web_host:$port"
echo "LLM_BASE_URL=$url"

#!/usr/bin/env bash
# LINE / LIFF Developer CLI helpers for nihongo
# Docs: https://developers.line.biz/en/docs/liff/liff-cli/
set -euo pipefail

cd "$(dirname "$0")/.."

CLI=(liff-cli)
if ! command -v liff-cli >/dev/null 2>&1; then
  CLI=(npx --yes @line/liff-cli)
fi

CHANNEL_ID="${LINE_CHANNEL_ID:-}"
LIFF_ID="${NEXT_PUBLIC_LIFF_ID:-${NEXT_PUBLIC_LINE_LIFF_ID:-}}"
APP_URL="${LIFF_APP_URL:-http://localhost:3000/}"
PROXY_PORT="${LIFF_PROXY_PORT:-9000}"

if [[ -f .liffrc ]]; then
  if [[ -z "$CHANNEL_ID" ]]; then
    CHANNEL_ID="$(node -e "const fs=require('fs'); const c=JSON.parse(fs.readFileSync('.liffrc','utf8')); process.stdout.write(c.channelId||'')")"
  fi
  if [[ -z "$LIFF_ID" ]]; then
    LIFF_ID="$(node -e "const fs=require('fs'); const c=JSON.parse(fs.readFileSync('.liffrc','utf8')); process.stdout.write(c.liffId||'')")"
  fi
fi

port_in_use() {
  local port="$1"
  # Real bind probe — lsof misses Zscaler / some VPN listeners on :9000
  # node exit 0 => busy, exit 1 => free
  node -e "
    const n=require('net');
    const s=n.createServer();
    s.once('error',()=>process.exit(0));
    s.listen(Number(process.argv[1]),'::',()=>{s.close(()=>process.exit(1));});
  " "$port" >/dev/null 2>&1
}

find_free_port() {
  local start="${1:-9001}"
  local p
  for p in "$start" 9001 9002 9010 9100 9200; do
    if ! port_in_use "$p"; then
      echo "$p"
      return 0
    fi
  done
  return 1
}

who_listens() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | awk 'NR==1 || NR==2 {print}'
}

require_certs() {
  if [[ ! -f localhost.pem || ! -f localhost-key.pem ]]; then
    echo "Missing certs. Run: pnpm liff:certs"
    exit 1
  fi
}

require_liff_id() {
  [[ -n "$LIFF_ID" ]] || { echo "Missing LIFF id (.liffrc / NEXT_PUBLIC_LIFF_ID)"; exit 1; }
}

CMD="${1:-help}"
shift || true

case "$CMD" in
  help|-h|--help)
    cat <<EOF
Nihongo LIFF CLI wrapper

  ./scripts/liff.sh doctor          Check ports / certs / channel
  ./scripts/liff.sh status          List LIFF apps on the channel
  ./scripts/liff.sh use             Set default channel from .liffrc
  ./scripts/liff.sh add             Register channel (prompts for secret)
  ./scripts/liff.sh create [url]    Create a LIFF app (https endpoint)
  ./scripts/liff.sh update-url [u]  Point LIFF endpoint at a URL
  ./scripts/liff.sh certs           Create localhost.pem via mkcert
  ./scripts/liff.sh serve           HTTPS proxy → ${APP_URL}
  ./scripts/liff.sh serve-ngrok     Same via ngrok (needs NGROK_AUTHTOKEN)
  ./scripts/liff.sh inspect         serve + LIFF Inspector
  ./scripts/liff.sh free-ports      Show (and optionally kill) 3000/9000 holders

Env overrides:
  LIFF_APP_URL=http://localhost:3000/
  LIFF_PROXY_PORT=9001

Channel: ${CHANNEL_ID:-"(unset)"}
LIFF ID: ${LIFF_ID:-"(unset)"}
EOF
    ;;
  doctor)
    echo "Channel: ${CHANNEL_ID:-unset}"
    echo "LIFF ID: ${LIFF_ID:-unset}"
    echo "App URL: $APP_URL"
    echo "Proxy port preference: $PROXY_PORT"
    echo
    if [[ -f localhost.pem && -f localhost-key.pem ]]; then
      echo "Certs: OK (localhost.pem)"
    else
      echo "Certs: MISSING — run pnpm liff:certs"
    fi
    echo
    if port_in_use 3000; then
      echo "Port 3000: IN USE (good if Next is already running)"
      who_listens 3000
    else
      echo "Port 3000: free — start Next with: pnpm dev"
    fi
    if port_in_use "$PROXY_PORT"; then
      echo "Port $PROXY_PORT: IN USE — will auto-pick another for serve"
      who_listens "$PROXY_PORT"
    else
      echo "Port $PROXY_PORT: free"
    fi
    ;;
  status)
    "${CLI[@]}" channel use "$CHANNEL_ID"
    "${CLI[@]}" app list --channel-id "$CHANNEL_ID"
    echo
    echo "LIFF URL: https://liff.line.me/${LIFF_ID}"
    ;;
  use)
    [[ -n "$CHANNEL_ID" ]] || { echo "Missing channel id (.liffrc / LINE_CHANNEL_ID)"; exit 1; }
    "${CLI[@]}" channel use "$CHANNEL_ID"
    ;;
  add)
    [[ -n "$CHANNEL_ID" ]] || { echo "Usage: LINE_CHANNEL_ID=... ./scripts/liff.sh add"; exit 1; }
    "${CLI[@]}" channel add "$CHANNEL_ID"
    "${CLI[@]}" channel use "$CHANNEL_ID"
    ;;
  create)
    ENDPOINT="${1:-https://localhost:${PROXY_PORT}/}"
    [[ -n "$CHANNEL_ID" ]] || { echo "Missing channel id"; exit 1; }
    "${CLI[@]}" app create \
      --channel-id "$CHANNEL_ID" \
      --name "Nihon Quest Fullstack" \
      --view-type full \
      --endpoint-url "$ENDPOINT"
    ;;
  update-url)
    ENDPOINT="${1:-https://localhost:${PROXY_PORT}/}"
    require_liff_id
    "${CLI[@]}" app update \
      --liff-id "$LIFF_ID" \
      --channel-id "$CHANNEL_ID" \
      --endpoint-url "$ENDPOINT"
    ;;
  certs)
    if ! command -v mkcert >/dev/null 2>&1; then
      echo "Install mkcert first: brew install mkcert && mkcert -install"
      exit 1
    fi
    mkcert -install
    mkcert localhost
    echo "Created localhost.pem + localhost-key.pem"
    ;;
  free-ports)
    echo "Listeners:"
    who_listens 3000 || echo "3000: (none)"
    who_listens 9000 || echo "9000: (none)"
    echo
    if [[ "${1:-}" == "--kill" ]]; then
      for port in 3000 9000; do
        pids="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null || true)"
        if [[ -n "$pids" ]]; then
          echo "Killing $port → $pids"
          # shellcheck disable=SC2086
          kill $pids || true
        fi
      done
      sleep 1
      echo "Done."
    else
      echo "To free them: ./scripts/liff.sh free-ports --kill"
    fi
    ;;
  serve|inspect)
    require_liff_id
    require_certs
    if ! port_in_use 3000; then
      echo "Nothing is listening on :3000."
      echo "Start Next in another terminal: pnpm dev"
      echo "Or reuse an existing server, then re-run serve."
      exit 1
    fi
    if port_in_use "$PROXY_PORT"; then
      FREE="$(find_free_port "$PROXY_PORT" || true)"
      if [[ -z "${FREE:-}" ]]; then
        echo "Proxy ports 9000–9100 are busy. Free one with:"
        echo "  ./scripts/liff.sh free-ports --kill"
        exit 1
      fi
      echo "Port $PROXY_PORT busy → using $FREE"
      PROXY_PORT="$FREE"
    fi
    echo "Proxying $APP_URL → https://localhost:${PROXY_PORT}/"
    echo "LIFF URL: https://liff.line.me/${LIFF_ID}"
    if [[ "$CMD" == "inspect" ]]; then
      "${CLI[@]}" serve \
        --liff-id "$LIFF_ID" \
        --url "$APP_URL" \
        --local-proxy-port "$PROXY_PORT" \
        --inspect
    else
      "${CLI[@]}" serve \
        --liff-id "$LIFF_ID" \
        --url "$APP_URL" \
        --local-proxy-port "$PROXY_PORT"
    fi
    ;;
  serve-ngrok)
    require_liff_id
    [[ -n "${NGROK_AUTHTOKEN:-}" ]] || { echo "Set NGROK_AUTHTOKEN"; exit 1; }
    if ! port_in_use 3000; then
      echo "Nothing on :3000 — run pnpm dev first"
      exit 1
    fi
    "${CLI[@]}" serve --liff-id "$LIFF_ID" --url "$APP_URL" --proxy-type ngrok
    ;;
  *)
    "${CLI[@]}" "$CMD" "$@"
    ;;
esac

#!/usr/bin/env bash
# Add Vercel + local callback URLs to the existing Okta OIDC app.
# Requires OKTA_ORG_URL, OKTA_CLIENT_ID, and OKTA_API_TOKEN in the environment or .env.local.
# Create the token in Admin → Security → API → Tokens. The Okta CLI token is separate.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
load_dotenv() {
  local file="$1" line key val
  [[ -f "$file" ]] || return 0
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "${line}" || "${line}" =~ ^[[:space:]]*# ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    val="${val%$'\r'}"
    if [[ "$val" == \"*\" ]]; then
      val="${val#\"}"
      val="${val%\"}"
    elif [[ "$val" == \'*\' ]]; then
      val="${val#\'}"
      val="${val%\'}"
    fi
    export "$key=$val"
  done < "$file"
}
load_dotenv "$ROOT/.env.local"

# After `okta login`, reuse the CLI token if OKTA_API_TOKEN is not set.
if [[ -z "${OKTA_API_TOKEN:-}" && -f "$HOME/.okta/okta.yaml" ]]; then
  OKTA_API_TOKEN="$(python3 - <<'PY'
from pathlib import Path
text = Path.home().joinpath(".okta/okta.yaml").read_text()
for part in text.replace(",", " ").replace("}", " ").split():
    if part.startswith("token:"):
        print(part.split(":", 1)[1].strip().strip("'\""))
        break
PY
)"
  export OKTA_API_TOKEN
fi
if [[ -z "${OKTA_ORG_URL:-}" && -f "$HOME/.okta/okta.yaml" ]]; then
  OKTA_ORG_URL="$(python3 - <<'PY'
from pathlib import Path
import re
text = Path.home().joinpath(".okta/okta.yaml").read_text()
m = re.search(r"orgUrl:\s*'([^']+)'", text)
print(m.group(1) if m else "")
PY
)"
  export OKTA_ORG_URL
fi

ORG_URL="${OKTA_ORG_URL:-}"
CLIENT_ID="${OKTA_CLIENT_ID:-}"
TOKEN="${OKTA_API_TOKEN:-}"

if [[ -z "$ORG_URL" || -z "$CLIENT_ID" || -z "$TOKEN" ]]; then
  echo "Set OKTA_ORG_URL, OKTA_CLIENT_ID, and OKTA_API_TOKEN in .env.local, then re-run."
  echo "Create the API token at: ${ORG_URL:-https://integrator-6797994.okta.com}/admin/access/api/tokens"
  exit 1
fi

ORG_URL="${ORG_URL%/}"
export OKTA_ORG_URL ORG_URL OKTA_CLIENT_ID TOKEN

python3 <<'PY'
import json, os, urllib.request

org = os.environ["ORG_URL"]
client_id = os.environ["OKTA_CLIENT_ID"]
token = os.environ["TOKEN"]
headers = {
    "Authorization": f"SSWS {token}",
    "Accept": "application/json",
    "Content-Type": "application/json",
}

def req(url, method="GET", body=None):
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(url, data=data, method=method, headers=headers)
    with urllib.request.urlopen(request) as res:
        return json.load(res)

apps = req(f"{org}/api/v1/apps?limit=200")
app = next(
    (
        item
        for item in apps
        if ((item.get("credentials") or {}).get("oauthClient") or {}).get("client_id") == client_id
    ),
    None,
)
if not app:
    raise SystemExit("No Okta app found for OKTA_CLIENT_ID.")

oauth = app.setdefault("settings", {}).setdefault("oauthClient", {})
redirects = set(oauth.get("redirect_uris") or [])
redirects.update(
    [
        "http://localhost:3001/api/auth/callback/okta",
        "https://osaka-ledgerlens.vercel.app/api/auth/callback/okta",
        "https://osakaoaks.org/api/auth/callback/okta",
        "https://osaka-ledgerlens-git-feat-ledgerlens-1ef530-jorelfujis-projects.vercel.app/api/auth/callback/okta",
        "https://*-jorelfujis-projects.vercel.app/api/auth/callback/okta",
    ]
)
logouts = set(oauth.get("post_logout_redirect_uris") or [])
logouts.update(
    [
        "http://localhost:3001",
        "https://osaka-ledgerlens.vercel.app",
        "https://osakaoaks.org",
        "https://osaka-ledgerlens-git-feat-ledgerlens-1ef530-jorelfujis-projects.vercel.app",
    ]
)
oauth["redirect_uris"] = sorted(redirects)
oauth["post_logout_redirect_uris"] = sorted(logouts)
updated = req(f"{org}/api/v1/apps/{app['id']}", method="PUT", body=app)
print("Updated redirect URIs:")
for uri in updated.get("settings", {}).get("oauthClient", {}).get("redirect_uris", []):
    print(" ", uri)
PY

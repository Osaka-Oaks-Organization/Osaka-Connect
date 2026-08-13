#!/usr/bin/env python3
"""Rotate Okta client secret for VeteransConnect and sync .env.local.

Does not print the secret. Uses ~/.okta/okta.yaml SSWS token.
Keeps confidential client + client_secret auth (do NOT switch to public key).
"""
from __future__ import annotations

import json
import re
import urllib.error
import urllib.request
from pathlib import Path

ORG = "https://integrator-6797994.okta.com"
CLIENT_ID = "0oa161j3w34Vhe0Pw698"
ENV_PATH = Path(".env.local")


def load_token() -> str:
    raw = Path.home().joinpath(".okta/okta.yaml").read_text()
    lines = [ln.rstrip() for ln in raw.splitlines() if ln.strip() and not ln.strip().startswith("#")]
    stack: list[tuple[int, str]] = []
    vals: dict[str, str] = {}
    for ln in lines:
        indent = len(ln) - len(ln.lstrip(" "))
        key, _, val = ln.lstrip().partition(":")
        key, val = key.strip(), val.strip().strip('"').strip("'")
        while stack and stack[-1][0] >= indent:
            stack.pop()
        path = ".".join([k for _, k in stack] + [key])
        stack.append((indent, key))
        if val:
            vals[path] = val
    for k, v in vals.items():
        if k.endswith(".token") or k.endswith("Token") or k == "token":
            return v
    raise SystemExit("No Okta API token in ~/.okta/okta.yaml — run: okta login")


def req(token: str, method: str, path: str, body=None):
    headers = {
        "Authorization": f"SSWS {token}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    data = None if body is None else json.dumps(body).encode()
    r = urllib.request.Request(f"{ORG}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=30) as res:
            rawb = res.read().decode()
            return res.status, json.loads(rawb) if rawb else None
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")


def set_env_secret(secret: str) -> None:
    if not ENV_PATH.exists():
        raise SystemExit(".env.local missing")
    text = ENV_PATH.read_text()
    line = f"OKTA_CLIENT_SECRET={secret}"
    if re.search(r"^OKTA_CLIENT_SECRET=.*$", text, re.M):
        text = re.sub(r"^OKTA_CLIENT_SECRET=.*$", line, text, count=1, flags=re.M)
    else:
        text = text.rstrip() + "\n" + line + "\n"
    # Ensure client id pinned
    if not re.search(r"^OKTA_CLIENT_ID=", text, re.M):
        text = text.rstrip() + f"\nOKTA_CLIENT_ID={CLIENT_ID}\n"
    else:
        text = re.sub(
            r"^OKTA_CLIENT_ID=.*$",
            f"OKTA_CLIENT_ID={CLIENT_ID}",
            text,
            count=1,
            flags=re.M,
        )
    ENV_PATH.write_text(text)


def main() -> None:
    token = load_token()

    st, app = req(token, "GET", f"/api/v1/apps/{CLIENT_ID}")
    if st != 200:
        raise SystemExit(f"GET app failed: {st} {app}")
    oauth = (app.get("settings") or {}).get("oauthClient") or {}
    print("app=", app.get("label"), "status=", app.get("status"))
    print("application_type=", oauth.get("application_type"))
    print("token_endpoint_auth_method=", oauth.get("token_endpoint_auth_method"))

    # Ensure confidential client secret auth (undo any public-key mistake)
    if oauth.get("token_endpoint_auth_method") not in (None, "client_secret_basic", "client_secret_post"):
        print("restoring client_secret_basic auth method")
        settings = app.get("settings") or {}
        oauth_client = dict(settings.get("oauthClient") or {})
        oauth_client["token_endpoint_auth_method"] = "client_secret_basic"
        st, app = req(
            token,
            "PUT",
            f"/api/v1/apps/{CLIENT_ID}",
            {
                "name": app.get("name"),
                "label": app.get("label"),
                "signOnMode": app.get("signOnMode"),
                "credentials": app.get("credentials"),
                "settings": {"oauthClient": oauth_client},
            },
        )
        print("RESTORE_AUTH_METHOD", st)
        if st >= 400:
            print(app)

    # Rotate client secret. Okta allows max 2 secrets — free a slot first.
    st, secrets = req(token, "GET", f"/api/v1/apps/{CLIENT_ID}/credentials/secrets")
    if not isinstance(secrets, list):
        raise SystemExit(f"LIST_SECRETS failed: {st} {secrets}")
    print("secrets_before=", [(s.get("id"), s.get("status")) for s in secrets])

    # Delete inactive secrets to free capacity
    for s in secrets:
        if s.get("status") != "ACTIVE" and s.get("id"):
            st_del, out = req(
                token, "DELETE", f"/api/v1/apps/{CLIENT_ID}/credentials/secrets/{s['id']}"
            )
            print("DELETE_INACTIVE", s.get("id"), st_del)

    st, created = req(
        token,
        "POST",
        f"/api/v1/apps/{CLIENT_ID}/credentials/secrets",
        {"status": "ACTIVE"},
    )
    print("CREATE_SECRET", st)
    if st >= 400:
        print(created)
        # If still at max, deactivate oldest active (except we'll keep one), delete, retry
        st, secrets = req(token, "GET", f"/api/v1/apps/{CLIENT_ID}/credentials/secrets")
        print("secrets_retry_list=", [(s.get("id"), s.get("status")) for s in (secrets or [])])
        if isinstance(secrets, list) and len(secrets) >= 2:
            # Deactivate one active secret, delete it, then create
            for s in secrets:
                if s.get("status") == "ACTIVE" and s.get("id"):
                    st_d, _ = req(
                        token,
                        "POST",
                        f"/api/v1/apps/{CLIENT_ID}/credentials/secrets/{s['id']}/lifecycle/deactivate",
                    )
                    print("DEACTIVATE", s.get("id"), st_d)
                    st_del, _ = req(
                        token,
                        "DELETE",
                        f"/api/v1/apps/{CLIENT_ID}/credentials/secrets/{s['id']}",
                    )
                    print("DELETE", s.get("id"), st_del)
                    break
            st, created = req(
                token,
                "POST",
                f"/api/v1/apps/{CLIENT_ID}/credentials/secrets",
                {"status": "ACTIVE"},
            )
            print("CREATE_SECRET_RETRY", st)
            if st >= 400:
                print(created)
                # Last resort: sync whatever Okta currently returns on the app object
                st, app = req(token, "GET", f"/api/v1/apps/{CLIENT_ID}")
                oauth_cred = ((app.get("credentials") or {}).get("oauthClient") or {})
                existing = oauth_cred.get("client_secret")
                if not existing:
                    raise SystemExit("Unable to rotate or read current secret")
                set_env_secret(existing.strip())
                print("SYNCED_EXISTING_SECRET_TO_ENV len=", len(existing.strip()))
                print("DONE (synced existing; recreate docker)")
                return

    new_secret = None
    if isinstance(created, dict):
        new_secret = created.get("client_secret") or created.get("secret")
        print("new_secret_id=", created.get("id"))
        print("new_secret_status=", created.get("status"))
        print("new_secret_len=", len(new_secret or ""))

    if not new_secret:
        raise SystemExit("Rotation succeeded but secret value missing from response")

    set_env_secret(new_secret.strip())
    print("UPDATED .env.local OKTA_CLIENT_SECRET (value not printed)")

    # Deactivate older active secrets (keep the new one)
    st, secrets = req(token, "GET", f"/api/v1/apps/{CLIENT_ID}/credentials/secrets")
    if isinstance(secrets, list):
        print("secrets_total=", len(secrets))
        for s in secrets:
            sid = s.get("id")
            status = s.get("status")
            if sid and sid != created.get("id") and status == "ACTIVE":
                st3, out = req(
                    token,
                    "POST",
                    f"/api/v1/apps/{CLIENT_ID}/credentials/secrets/{sid}/lifecycle/deactivate",
                )
                print("DEACTIVATE_OLD", sid, st3)
                st_del, _ = req(
                    token, "DELETE", f"/api/v1/apps/{CLIENT_ID}/credentials/secrets/{sid}"
                )
                print("DELETE_OLD", sid, st_del)
            else:
                print("KEEP", sid, status)

    env = ENV_PATH.read_text()
    m = re.search(r"^OKTA_CLIENT_SECRET=(.*)$", env, re.M)
    env_secret = (m.group(1).strip().strip('"').strip("'") if m else "")
    print("env_matches_new=", env_secret == new_secret.strip())
    print("DONE — recreate docker: docker compose -f docker-compose.yml up -d --force-recreate")


if __name__ == "__main__":
    main()

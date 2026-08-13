#!/usr/bin/env python3
"""Fix Okta default auth-server access policy for VeteransConnect."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

ORG = "https://integrator-6797994.okta.com"
CLIENT_ID = "0oa161j3w34Vhe0Pw698"
POLICY_ID = "00p15wk1owmkgJJwh698"
RULE_ID = "0pr15wk1oywTw5IBq698"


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
    raise SystemExit("No Okta API token found in ~/.okta/okta.yaml — run: okta login")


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


def main() -> None:
    token = load_token()
    st, rule = req(
        token, "GET", f"/api/v1/authorizationServers/default/policies/{POLICY_ID}/rules/{RULE_ID}"
    )
    print("GET_RULE", st, "name=", (rule or {}).get("name"), "type=", (rule or {}).get("type"))
    if st != 200:
        raise SystemExit(rule)

    # RESOURCE_ACCESS rules must NOT list refresh_token in grantTypes — that
    # invalid combination causes "Policy evaluation failed" at authorize time.
    body = {
        k: rule[k] for k in ("type", "name", "priority", "status", "conditions", "actions") if k in rule
    }
    body["name"] = "Authorization Code + PKCE"
    body["status"] = "ACTIVE"
    body["conditions"] = {
        "people": {
            "users": {"include": [], "exclude": []},
            "groups": {"include": ["EVERYONE"], "exclude": []},
        },
        "grantTypes": {"include": ["authorization_code"]},
        "scopes": {"include": ["openid", "profile", "email", "groups", "offline_access"]},
    }
    st, updated = req(
        token,
        "PUT",
        f"/api/v1/authorizationServers/default/policies/{POLICY_ID}/rules/{RULE_ID}",
        body,
    )
    print("UPDATE_FIX_GRANTTYPES", st)
    if st != 200:
        print(updated)
        # Keep people shape from GET if empty include lists are rejected
        body["conditions"]["people"] = rule["conditions"].get("people")
        st, updated = req(
            token,
            "PUT",
            f"/api/v1/authorizationServers/default/policies/{POLICY_ID}/rules/{RULE_ID}",
            body,
        )
        print("UPDATE_KEEP_PEOPLE", st)
        if st != 200:
            print(updated)
            raise SystemExit(1)

    print("grantTypes=", updated["conditions"].get("grantTypes"))
    print("scopes=", updated["conditions"].get("scopes"))
    print("people=", updated["conditions"].get("people"))

    # Create catch-all Default Policy
    st, policies = req(token, "GET", "/api/v1/authorizationServers/default/policies")
    names = [p.get("name") for p in policies]
    print("POLICIES", names)
    if not any(n and "default" in n.lower() for n in names):
        st, created = req(
            token,
            "POST",
            "/api/v1/authorizationServers/default/policies",
            {
                "name": "Default Policy",
                "description": "Catch-all access policy",
                "status": "ACTIVE",
                "priority": 99,
                "conditions": {"clients": {"include": ["ALL_CLIENTS"]}},
            },
        )
        print("CREATE_DEFAULT_POLICY", st)
        if st >= 400:
            print(created)
        else:
            pid = created["id"]
            st2, rule2 = req(
                token,
                "POST",
                f"/api/v1/authorizationServers/default/policies/{pid}/rules",
                {
                    "name": "Default Allow",
                    "priority": 1,
                    "status": "ACTIVE",
                    "conditions": {
                        "people": {"groups": {"include": ["EVERYONE"]}},
                        "grantTypes": {
                            "include": [
                                "authorization_code",
                                "implicit",
                                "client_credentials",
                                "password",
                            ]
                        },
                        "scopes": {
                            "include": ["openid", "profile", "email", "groups", "offline_access"]
                        },
                    },
                    "actions": {
                        "token": {
                            "accessTokenLifetimeMinutes": 60,
                            "refreshTokenLifetimeMinutes": 0,
                            "refreshTokenWindowMinutes": 10080,
                        }
                    },
                },
            )
            print("CREATE_DEFAULT_RULE", st2)
            if st2 >= 400:
                print(rule2)

    # Auth policy mapping
    st, auth_policies = req(token, "GET", "/api/v1/policies?type=ACCESS_POLICY")
    target = None
    if isinstance(auth_policies, list):
        for p in auth_policies:
            st2, maps = req(token, "GET", f"/api/v1/policies/{p['id']}/mappings")
            linked = []
            if isinstance(maps, list):
                for m in maps:
                    href = ((m.get("_links") or {}).get("resource") or {}).get("href") or ""
                    linked.append(href.rstrip("/").split("/")[-1])
            hit = CLIENT_ID in linked
            print(
                f"AUTH_POLICY {p.get('name')} status={p.get('status')} hit={hit}"
            )
            if p.get("name") == "VeteransConnect 1FA Policy":
                target = p
        if target is not None:
            st3, mapped = req(
                token, "PUT", f"/api/v1/apps/{CLIENT_ID}/policies/{target['id']}"
            )
            print("MAP_APP_TO_1FA", st3, "ok" if st3 < 400 else mapped)


if __name__ == "__main__":
    main()

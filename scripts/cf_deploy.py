#!/usr/bin/env python3
"""Cloudflare deploy helper for Noori Masjid (D1 migration + Worker upload).

Auth is injected via dynamic-credential surrogates (custom.cloudflare-masjid);
this script never handles raw secrets.

Usage:
  python3 scripts/cf_deploy.py settings     # read worker bindings (names/types only)
  python3 scripts/cf_deploy.py migrate      # D1 multi-ledger migration (idempotent)
  python3 scripts/cf_deploy.py worker       # upload worker/index.js, keep secrets
  python3 scripts/cf_deploy.py verify-db    # counts + totals from D1
"""
import json
import os
import secrets
import sys
import urllib.error
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response  # noqa: E402

API = "https://api.cloudflare.com/client/v4"
HOSTS = ["api.cloudflare.com"]
CRED = "custom.cloudflare-masjid"
DOMAIN = "noorimasjidghanghori.in"
DB_ID = "b62697bc-abf1-48c5-9851-f69bf65320f6"
WORKER = "raza-masjid-api"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def req(method, path, body=None, headers=None):
    h = dict(headers or {})
    data = None
    if isinstance(body, (bytes, bytearray)):
        data = bytes(body)
    elif body is not None:
        data = json.dumps(body).encode()
        h.setdefault("Content-Type", "application/json")
    r = urllib.request.Request(API + path, data=data, method=method, headers=h)
    add_surrogate_to_request(r, CRED, allowed_hosts=HOSTS)
    try:
        resp = urllib.request.urlopen(r, timeout=90)
        out = read_json_response(resp)
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read().decode("utf-8", "replace"))
        except Exception:
            err = {"http_status": e.code}
        raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {json.dumps(err)[:800]}")
    if isinstance(out, dict) and out.get("success") is False:
        raise RuntimeError(f"{method} {path} -> success:false: {json.dumps(out.get('errors'))[:800]}")
    return out


def account_id():
    out = req("GET", "/zones?per_page=50")
    for z in out.get("result", []):
        if z["name"] == DOMAIN:
            return z["account"]["id"]
    raise RuntimeError(f"zone {DOMAIN} not visible to token")


def d1(sql, params=None):
    aid = account_id()
    out = req("POST", f"/accounts/{aid}/d1/database/{DB_ID}/query",
              {"sql": sql, "params": params or []})
    result = out.get("result") or []
    rows = []
    for part in result:
        rows.extend(part.get("results") or [])
    return rows


def cmd_settings():
    aid = account_id()
    out = req("GET", f"/accounts/{aid}/workers/scripts/{WORKER}/settings")
    r = out.get("result") or {}
    print("compatibility_date:", r.get("compatibility_date"))
    print("compatibility_flags:", r.get("compatibility_flags"))
    for b in r.get("bindings") or []:
        # names/types only — never print secret values
        print("binding:", b.get("type"), b.get("name"),
              ("db=" + b["database_id"]) if b.get("database_id") else "")


def cmd_verify_db():
    for table in ("donations", "expenses"):
        rows = d1(f"SELECT COUNT(*) AS c, COALESCE(SUM(amount),0) AS total FROM {table}")
        print(table, rows)
    try:
        print("ledgers", d1("SELECT id, title, slug, description FROM ledgers ORDER BY id"))
        print("donations by ledger", d1(
            "SELECT ledger_id, COUNT(*) AS c, SUM(amount) AS total FROM donations GROUP BY ledger_id"))
        print("expenses by ledger", d1(
            "SELECT ledger_id, COUNT(*) AS c, SUM(amount) AS total FROM expenses GROUP BY ledger_id"))
    except Exception as e:
        print("ledgers not migrated yet:", e)


def cmd_migrate():
    print("before:")
    cmd_verify_db()
    d1("""CREATE TABLE IF NOT EXISTS ledgers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )""")
    d1("INSERT OR IGNORE INTO ledgers (id, title, description) VALUES (1, ?, ?)",
       ["Main Ledger", "Masjid ka main chanda-kharcha hisaab"])
    for table in ("donations", "expenses"):
        cols = [r["name"] for r in d1(f"PRAGMA table_info({table})")]
        print(table, "columns:", cols)
        if "ledger_id" not in cols:
            d1(f"ALTER TABLE {table} ADD COLUMN ledger_id INTEGER NOT NULL DEFAULT 1")
            print(table, "ledger_id column added (existing rows -> Main Ledger)")
        d1(f"CREATE INDEX IF NOT EXISTS idx_{table}_ledger ON {table}(ledger_id)")
    # Slug (URL naam): /ledger/<slug>
    cols = [r["name"] for r in d1("PRAGMA table_info(ledgers)")]
    if "slug" not in cols:
        d1("ALTER TABLE ledgers ADD COLUMN slug TEXT NOT NULL DEFAULT ''")
        print("ledgers slug column added")
    d1("UPDATE ledgers SET slug='main-ledger' WHERE id=1 AND (slug='' OR slug IS NULL)")
    d1("UPDATE ledgers SET slug='ledger-' || id WHERE slug='' OR slug IS NULL")
    d1("CREATE UNIQUE INDEX IF NOT EXISTS idx_ledgers_slug ON ledgers(slug)")
    print("after:")
    cmd_verify_db()


def encode_multipart(fields):
    boundary = "----cfworker" + secrets.token_hex(12)
    buf = bytearray()
    for name, filename, content, ctype in fields:
        buf += f"--{boundary}\r\n".encode()
        disp = f'form-data; name="{name}"'
        if filename:
            disp += f'; filename="{filename}"'
        buf += f"Content-Disposition: {disp}\r\n".encode()
        if ctype:
            buf += f"Content-Type: {ctype}\r\n".encode()
        buf += b"\r\n" + content + b"\r\n"
    buf += f"--{boundary}--\r\n".encode()
    return bytes(buf), "multipart/form-data; boundary=" + boundary


def cmd_worker():
    aid = account_id()
    with open(os.path.join(ROOT, "worker", "index.js"), "rb") as f:
        code = f.read()
    metadata = {
        "main_module": "index.js",
        "compatibility_date": "2026-11-01",
        "bindings": [
            {"type": "d1", "name": "DB", "database_id": DB_ID},
        ],
        # TOKEN_SECRET jaisi existing secrets deploy par delete na hon
        "keep_bindings": ["secret_text", "secret_key"],
    }
    body, ctype = encode_multipart([
        ("metadata", None, json.dumps(metadata).encode(), "application/json"),
        ("index.js", "index.js", code, "application/javascript+module"),
    ])
    out = req("PUT", f"/accounts/{aid}/workers/scripts/{WORKER}", body,
              {"Content-Type": ctype})
    print("worker uploaded:", (out.get("result") or {}).get("id"))
    # workers.dev route on rakho
    req("POST", f"/accounts/{aid}/workers/scripts/{WORKER}/subdomain", {"enabled": True})
    print("workers.dev subdomain enabled")
    cmd_settings()


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "settings"
    {"settings": cmd_settings, "migrate": cmd_migrate,
     "worker": cmd_worker, "verify-db": cmd_verify_db}[cmd]()

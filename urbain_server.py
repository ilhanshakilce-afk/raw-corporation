#!/usr/bin/env python3
"""
URBAIN — Security-Hardened Production Storefront, Media Streaming & SQLite WAL API Server
(urbain_server.py)

Security Architecture:
  1. Strict Static File Allowlist & Realpath Jail: Blocks .db, .py, .sh, .md, dotfiles,
     and directory traversal; stores SQLite safely inside .private_data/ (0700).
  2. 100% Server-Side Price & Total Calculation: Parses authoritative prices from
     products_data.js; ignores client-supplied prices to defeat price tampering.
  3. Mandatory Verified OTP Session on Order Creation + Per-IP & Per-Email Rate Limits.
  4. Loopback-Only Dev OTP Preview: Never exposes previewCode on public hostnames.
  5. CSRF Protection (Same-Origin Origin/Referer + JSON Content-Type enforcement)
     & HttpOnly + SameSite=Strict (+ Secure on HTTPS) session cookies.
  6. Full HTTP Security Headers (CSP with frame-ancestors 'self', X-Frame-Options,
     nosniff, COOP, Permissions-Policy) + 15s Slowloris socket timeout.
"""
import argparse
import datetime
import email.message
import gzip
import hashlib
import hmac
import http.cookies
import http.server
import io
import json
import mimetypes
import os
import re
import secrets
import shutil
import smtplib
import sqlite3
import ssl
import threading
import time
import urllib.parse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REAL_BASE_DIR = os.path.realpath(BASE_DIR)

PRIVATE_DATA_DIR = os.path.join(BASE_DIR, ".private_data")
os.makedirs(PRIVATE_DATA_DIR, mode=0o700, exist_ok=True)
try:
    os.chmod(PRIVATE_DATA_DIR, 0o700)
except OSError:
    pass

# Seamless migration if legacy urbain_atelier.db existed in root
LEGACY_DB_PATH = os.path.join(BASE_DIR, "urbain_atelier.db")
DEFAULT_DB_PATH = os.path.join(PRIVATE_DATA_DIR, "urbain_atelier.db")
if os.path.exists(LEGACY_DB_PATH) and not os.path.exists(DEFAULT_DB_PATH):
    for suffix in ("", "-wal", "-shm"):
        if os.path.exists(LEGACY_DB_PATH + suffix):
            shutil.move(LEGACY_DB_PATH + suffix, DEFAULT_DB_PATH + suffix)

DB_PATH = os.environ.get("URBAIN_DB_PATH", DEFAULT_DB_PATH)
URBAIN_ENV = os.environ.get("URBAIN_ENV", "development").strip().lower()
SENDER_EMAIL = os.environ.get("URBAIN_SENDER_EMAIL", "urbaindhaka@gmail.com")
GMAIL_APP_PASSWORD = os.environ.get("URBAIN_GMAIL_APP_PASSWORD", "").strip()
ADMIN_PASSCODE = os.environ.get("URBAIN_ADMIN_PASSCODE", "urbain2026")
OTP_TTL_SECONDS = 60
SESSION_TTL_SECONDS = 90 * 24 * 3600
YEAR_MS = int(365.25 * 24 * 3600 * 1000)

# Strict allowlist of public static file extensions
ALLOWED_PUBLIC_EXTENSIONS = {
    ".html", ".css", ".js", ".svg", ".png", ".jpg", ".jpeg",
    ".webp", ".gif", ".ico", ".mp4", ".webm", ".woff", ".woff2", ".ttf"
}

BLOCKED_HTML_FILENAMES = {
    "live_men_collection.html", "live_urbain_bd.html",
    "original_catalog_bar_snippet.html", "render_full.html", "test_compare.html"
}

HTTP_CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com; "
    "font-src 'self' https://fonts.gstatic.com https://cdn.fontshare.com https://api.fontshare.com data:; "
    "img-src 'self' data: blob:; "
    "media-src 'self' blob:; "
    "connect-src 'self'; "
    "frame-src 'self'; "
    "frame-ancestors 'self'; "
    "object-src 'none'; "
    "base-uri 'self';"
)

DB_LOCK = threading.RLock()
RATE_LOCK = threading.Lock()
RATE_BUCKETS = {}


def load_authoritative_catalog() -> tuple:
    """Parse official product prices & aliases directly from products_data.js."""
    catalog = {}
    aliases = {
        "bella": "belle",
        "urbanexclusive": "urban-exclusive",
        "nubuckurbanexclusive": "nubuck-urban-exclusive",
        "nubuckbackpack": "nubuck-backpack",
        "doppkit": "dopp-kit",
        "fannypack": "fanny-pack",
        "metrovault": "metro-vault",
        "crestpouch": "crest-pouch",
        "horizonclutch": "horizon-clutch",
        "sunglass": "sunglass-holder",
        "sunglassholder": "sunglass-holder",
    }
    pdata_path = os.path.join(BASE_DIR, "products_data.js")
    if os.path.isfile(pdata_path):
        raw = open(pdata_path, "r", encoding="utf-8").read()
        m = re.search(r"const\s+URBAIN_PRODUCTS_REGISTRY\s*=\s*(\{.*?\n\});", raw, re.S)
        if m:
            try:
                parsed = json.loads(m.group(1))
                for handle, obj in parsed.items():
                    catalog[handle.lower()] = {
                        "handle": handle.lower(),
                        "title": str(obj.get("title", handle)),
                        "price_num": int(round(float(obj.get("price_num", 0)))),
                        "images": list(obj.get("images") or []),
                    }
            except Exception:
                pass
    return catalog, aliases


AUTHORITATIVE_CATALOG, HANDLE_ALIASES = load_authoritative_catalog()


def resolve_catalog_product(raw_handle: str, raw_title: str = ""):
    clean = re.sub(r"[^a-z0-9_-]", "", str(raw_handle or "").lower().strip())
    if clean in AUTHORITATIVE_CATALOG:
        return AUTHORITATIVE_CATALOG[clean]
    if clean in HANDLE_ALIASES and HANDLE_ALIASES[clean] in AUTHORITATIVE_CATALOG:
        return AUTHORITATIVE_CATALOG[HANDLE_ALIASES[clean]]
    stripped = clean.replace("-", "")
    if stripped in HANDLE_ALIASES and HANDLE_ALIASES[stripped] in AUTHORITATIVE_CATALOG:
        return AUTHORITATIVE_CATALOG[HANDLE_ALIASES[stripped]]
    t_low = str(raw_title or "").lower().strip()
    for prod in AUTHORITATIVE_CATALOG.values():
        if prod["title"].lower() == t_low:
            return prod
    return None


def check_rate_limit(actor: str, action: str, max_hits: int, window_sec: int) -> bool:
    now = time.time()
    key = (actor, action)
    with RATE_LOCK:
        hits = [t for t in RATE_BUCKETS.get(key, []) if now - t < window_sec]
        if len(hits) >= max_hits:
            RATE_BUCKETS[key] = hits
            return False
        hits.append(now)
        RATE_BUCKETS[key] = hits
        return True


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db():
    with DB_LOCK:
        conn = get_db()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    email TEXT PRIMARY KEY,
                    full_name TEXT NOT NULL DEFAULT '',
                    phone10 TEXT NOT NULL DEFAULT '',
                    district TEXT NOT NULL DEFAULT '',
                    area TEXT NOT NULL DEFAULT '',
                    address TEXT NOT NULL DEFAULT '',
                    created_at INTEGER NOT NULL,
                    updated_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS otp_codes (
                    email TEXT PRIMARY KEY,
                    code_hash TEXT NOT NULL,
                    expires_at REAL NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    email TEXT NOT NULL,
                    is_admin INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL
                );

                CREATE TABLE IF NOT EXISTS orders (
                    order_no TEXT PRIMARY KEY,
                    timestamp INTEGER NOT NULL,
                    date_text TEXT NOT NULL,
                    channel TEXT NOT NULL DEFAULT 'online',
                    status TEXT NOT NULL DEFAULT 'Order Confirmed',
                    dispatch_stage INTEGER NOT NULL DEFAULT 2,
                    dispatched INTEGER NOT NULL DEFAULT 0,
                    courier_note TEXT NOT NULL DEFAULT '',
                    shipping_zone TEXT NOT NULL DEFAULT 'Inside Dhaka',
                    shipping_fee INTEGER NOT NULL DEFAULT 100,
                    subtotal_num INTEGER NOT NULL DEFAULT 0,
                    total_num INTEGER NOT NULL DEFAULT 0,
                    eta_text TEXT NOT NULL DEFAULT '2 to 3 business days',
                    customer_name TEXT NOT NULL DEFAULT '',
                    phone10 TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL DEFAULT '',
                    city TEXT NOT NULL DEFAULT '',
                    delivery_address TEXT NOT NULL DEFAULT '',
                    billing_address TEXT NOT NULL DEFAULT 'Same as shipping address',
                    payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery (COD)'
                );

                CREATE TABLE IF NOT EXISTS order_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    order_no TEXT NOT NULL,
                    handle TEXT NOT NULL DEFAULT '',
                    title TEXT NOT NULL,
                    color TEXT NOT NULL DEFAULT 'Signature',
                    price_num INTEGER NOT NULL DEFAULT 0,
                    qty INTEGER NOT NULL DEFAULT 1,
                    image TEXT NOT NULL DEFAULT '',
                    FOREIGN KEY(order_no) REFERENCES orders(order_no) ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
                CREATE INDEX IF NOT EXISTS idx_orders_phone10 ON orders(phone10);
                CREATE INDEX IF NOT EXISTS idx_orders_ts ON orders(timestamp DESC);
                CREATE INDEX IF NOT EXISTS idx_order_items_no ON order_items(order_no);
                """
            )
            now_s = time.time()
            conn.execute("DELETE FROM otp_codes WHERE expires_at < ?", (now_s,))
            conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now_s,))
            conn.commit()
        finally:
            conn.close()
    try:
        if os.path.exists(DB_PATH):
            os.chmod(DB_PATH, 0o600)
    except OSError:
        pass


def normalize_bd_phone10(raw: str) -> str:
    digits = re.sub(r"\D", "", str(raw or ""))
    if digits.startswith("880") and len(digits) == 13:
        digits = digits[3:]
    elif digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    if len(digits) == 10 and re.match(r"^1[3-9]\d{8}$", digits):
        return digits
    return ""


def clean_text(val, max_len: int = 200) -> str:
    s = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(val or "")).strip()
    return s[:max_len]


def format_bdt(amount: int) -> str:
    n = max(0, int(round(float(amount or 0))))
    return f"Tk {n:,}.00 BDT"


def hash_secret(val: str) -> str:
    return hashlib.sha256(val.encode("utf-8")).hexdigest()


def send_gmail_otp(to_email: str, code: str) -> bool:
    if not GMAIL_APP_PASSWORD:
        return False
    msg = email.message.EmailMessage()
    msg["Subject"] = f"{code} is your URBAIN verification code"
    msg["From"] = f"URBAIN Atelier <{SENDER_EMAIL}>"
    msg["To"] = to_email
    msg.set_content(
        f"Welcome to URBAIN.\n\n"
        f"Your one-time verification code is: {code}\n"
        f"This code expires in 1 minute (60 seconds).\n\n"
        f"URBAIN Flagship Salon — Stitches BD, House 142, Road 12, Banani, Dhaka"
    )
    ctx = ssl.create_default_context()
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ctx, timeout=10) as smtp:
        smtp.login(SENDER_EMAIL, GMAIL_APP_PASSWORD)
        smtp.send_message(msg)
    return True


def serialize_order(conn: sqlite3.Connection, row: sqlite3.Row, mask_pii: bool = False) -> dict:
    items_rows = conn.execute(
        "SELECT handle, title, color, price_num, qty, image FROM order_items WHERE order_no = ? ORDER BY id ASC",
        (row["order_no"],),
    ).fetchall()
    items = [
        {
            "handle": ir["handle"],
            "title": ir["title"],
            "color": ir["color"],
            "priceNum": ir["price_num"],
            "qty": ir["qty"],
            "image": ir["image"],
        }
        for ir in items_rows
    ]
    stage = int(row["dispatch_stage"] or 2)
    dispatched = bool(row["dispatched"] or stage >= 3)
    out = {
        "orderNo": row["order_no"],
        "timestamp": row["timestamp"],
        "dateText": row["date_text"],
        "channel": row["channel"],
        "status": row["status"],
        "dispatchStage": stage,
        "dispatched": dispatched,
        "courierNote": row["courier_note"] or "",
        "shippingZone": row["shipping_zone"],
        "shippingFee": row["shipping_fee"],
        "subtotalNum": row["subtotal_num"],
        "totalNum": row["total_num"],
        "totalFormatted": format_bdt(row["total_num"]),
        "etaText": row["eta_text"],
        "city": row["city"],
        "paymentMethod": row["payment_method"],
        "items": items,
    }
    if not mask_pii:
        out["customerName"] = row["customer_name"]
        out["phone10"] = row["phone10"]
        out["email"] = row["email"]
        out["deliveryAddress"] = row["delivery_address"]
        out["billingAddress"] = row["billing_address"]
    else:
        nm = row["customer_name"] or "URBAIN Client"
        out["customerName"] = nm.split()[0] + "***" if nm else "Client"
    return out


def generate_unique_order_no(conn: sqlite3.Connection) -> str:
    for _ in range(30):
        cand = f"URB-{100000 + secrets.randbelow(900000)}"
        exists = conn.execute("SELECT 1 FROM orders WHERE order_no = ?", (cand,)).fetchone()
        if not exists:
            return cand
    return f"URB-{int(time.time()) % 1000000:06d}"


class UrbainProductionHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 15  # Defends against Slowloris idle socket exhaustion

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def _client_ip(self) -> str:
        # Only trust X-Forwarded-For when explicitly behind a trusted reverse proxy
        if os.environ.get("URBAIN_TRUST_PROXY") == "1":
            xff = self.headers.get("X-Forwarded-For", "")
            if xff:
                return xff.split(",")[0].strip()
        return self.client_address[0] if self.client_address else "127.0.0.1"

    def _is_loopback_dev(self) -> bool:
        if URBAIN_ENV == "production":
            return False
        host_hdr = (self.headers.get("Host", "") or "").split(":")[0].lower()
        return host_hdr in ("localhost", "127.0.0.1", "[::1]")

    def _is_https(self) -> bool:
        return self.headers.get("X-Forwarded-Proto", "").lower() == "https" or URBAIN_ENV == "production"

    def _add_security_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Content-Security-Policy", HTTP_CSP_POLICY)

    def _verify_csrf_and_json(self) -> bool:
        ctype = (self.headers.get("Content-Type", "") or "").lower()
        if "application/json" not in ctype:
            self._send_json(415, {"ok": False, "error": "JSON Content-Type required."})
            return False
        host = (self.headers.get("Host", "") or "").lower()
        origin = (self.headers.get("Origin", "") or "").lower()
        referer = (self.headers.get("Referer", "") or "").lower()
        if origin:
            parsed_orig = urllib.parse.urlparse(origin).netloc.lower()
            if host and parsed_orig != host:
                self._send_json(403, {"ok": False, "error": "Cross-origin request forbidden."})
                return False
        elif referer:
            parsed_ref = urllib.parse.urlparse(referer).netloc.lower()
            if host and parsed_ref != host:
                self._send_json(403, {"ok": False, "error": "Invalid request referer."})
                return False
        return True

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 64_000:
            return {}
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        try:
            data = json.loads(raw)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _send_json(self, status: int, payload: dict, set_cookie: str = None):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self._add_security_headers()
        if set_cookie:
            self.send_header("Set-Cookie", set_cookie)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _make_cookie(self, name: str, token: str, max_age: int) -> str:
        parts = [
            f"{name}={token}",
            "Path=/",
            f"Max-Age={max_age}",
            "HttpOnly",
            "SameSite=Strict",
        ]
        if self._is_https():
            parts.append("Secure")
        return "; ".join(parts)

    def _get_session_row(self, conn: sqlite3.Connection, require_admin: bool = False):
        token = ""
        raw_cookie = self.headers.get("Cookie", "")
        if raw_cookie:
            jar = http.cookies.SimpleCookie()
            try:
                jar.load(raw_cookie)
                cookie_name = "urbain_admin_session" if require_admin else "urbain_session"
                if cookie_name in jar:
                    token = jar[cookie_name].value
            except Exception:
                pass
        if not token:
            auth = self.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:].strip()
        if not token:
            return None
        row = conn.execute(
            "SELECT token, email, is_admin, expires_at FROM sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if not row or time.time() > row["expires_at"]:
            return None
        if require_admin and not row["is_admin"]:
            return None
        return row

    # ---------------- REST API ROUTING ----------------
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._handle_api_get(parsed)
            return
        self._serve_static_optimized(parsed.path, head_only=False)

    def do_HEAD(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._send_json(405, {"ok": False})
            return
        self._serve_static_optimized(parsed.path, head_only=True)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if not parsed.path.startswith("/api/"):
            self._send_json(404, {"ok": False, "error": "Not found"})
            return
        if not self._verify_csrf_and_json():
            return
        self._handle_api_post(parsed.path)

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/account/profile":
            if not self._verify_csrf_and_json():
                return
            self._handle_profile_update()
            return
        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_PATCH(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/admin/orders":
            if not self._verify_csrf_and_json():
                return
            self._handle_admin_patch_order()
            return
        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/account/me":
            if not self._verify_csrf_and_json():
                return
            self._handle_delete_account()
            return
        self._send_json(404, {"ok": False, "error": "Not found"})

    def _handle_api_get(self, parsed):
        qs = urllib.parse.parse_qs(parsed.query)
        ip = self._client_ip()

        if parsed.path == "/api/health":
            self._send_json(200, {"ok": True, "engine": "sqlite-wal-hardened", "ts": int(time.time() * 1000)})
            return

        if parsed.path == "/api/orders/track":
            if not check_rate_limit(ip, "track_order", max_hits=30, window_sec=60):
                self._send_json(429, {"ok": False, "error": "Too many tracking lookups. Please wait a moment."})
                return
            raw_no = clean_text(qs.get("order_no", [""])[0], 24).upper().lstrip("#")
            if re.match(r"^\d{6}$", raw_no):
                raw_no = "URB-" + raw_no
            if not re.match(r"^URB-[A-Z0-9\-]{4,16}$", raw_no):
                self._send_json(404, {"ok": False, "error": "Order not found."})
                return
            with DB_LOCK:
                conn = get_db()
                try:
                    row = conn.execute("SELECT * FROM orders WHERE UPPER(order_no) = ?", (raw_no,)).fetchone()
                    if not row:
                        self._send_json(404, {"ok": False, "error": "Order not found."})
                        return
                    self._send_json(200, {"ok": True, "order": serialize_order(conn, row, mask_pii=True)})
                finally:
                    conn.close()
            return

        if parsed.path == "/api/account/me":
            with DB_LOCK:
                conn = get_db()
                try:
                    sess = self._get_session_row(conn, require_admin=False)
                    if not sess:
                        self._send_json(200, {"ok": True, "loggedIn": False, "user": None})
                        return
                    u = conn.execute("SELECT * FROM users WHERE email = ?", (sess["email"],)).fetchone()
                    if not u:
                        self._send_json(200, {"ok": True, "loggedIn": False, "user": None})
                        return
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "loggedIn": True,
                            "user": {
                                "email": u["email"],
                                "fullName": u["full_name"],
                                "phone10": u["phone10"],
                                "district": u["district"],
                                "area": u["area"],
                                "address": u["address"],
                            },
                        },
                    )
                finally:
                    conn.close()
            return

        if parsed.path == "/api/account/orders":
            try:
                years = max(1, min(3, int(qs.get("years", ["3"])[0] or "3")))
            except ValueError:
                years = 3
            channel = (qs.get("channel", ["all"])[0] or "all").lower()
            if channel not in ("all", "online", "store"):
                channel = "all"
            cutoff = int(time.time() * 1000) - (years * YEAR_MS)
            with DB_LOCK:
                conn = get_db()
                try:
                    sess = self._get_session_row(conn, require_admin=False)
                    if not sess:
                        self._send_json(401, {"ok": False, "error": "Not logged in."})
                        return
                    u = conn.execute("SELECT * FROM users WHERE email = ?", (sess["email"],)).fetchone()
                    p10 = u["phone10"] if u else ""
                    if p10:
                        rows = conn.execute(
                            "SELECT * FROM orders WHERE timestamp >= ? AND (email = ? OR phone10 = ?) ORDER BY timestamp DESC",
                            (cutoff, sess["email"], p10),
                        ).fetchall()
                    else:
                        rows = conn.execute(
                            "SELECT * FROM orders WHERE timestamp >= ? AND email = ? ORDER BY timestamp DESC",
                            (cutoff, sess["email"]),
                        ).fetchall()
                    orders = [
                        serialize_order(conn, r, mask_pii=False)
                        for r in rows
                        if channel == "all" or r["channel"] == channel
                    ]
                    self._send_json(200, {"ok": True, "orders": orders})
                finally:
                    conn.close()
            return

        if parsed.path == "/api/admin/orders":
            q_filter = clean_text(qs.get("q", [""])[0], 80).lower()
            stage_filter = clean_text(qs.get("stage", ["all"])[0], 12)
            with DB_LOCK:
                conn = get_db()
                try:
                    sess = self._get_session_row(conn, require_admin=True)
                    if not sess:
                        self._send_json(401, {"ok": False, "error": "Admin authentication required."})
                        return
                    rows = conn.execute("SELECT * FROM orders ORDER BY timestamp DESC LIMIT 500").fetchall()
                    all_serialized = [serialize_order(conn, r, mask_pii=False) for r in rows]
                finally:
                    conn.close()

            total_rev = sum(o["totalNum"] for o in all_serialized)
            pending_cnt = sum(1 for o in all_serialized if o["dispatchStage"] < 3)
            dispatched_cnt = sum(1 for o in all_serialized if o["dispatchStage"] == 3)
            delivered_cnt = sum(1 for o in all_serialized if o["dispatchStage"] >= 4)

            filtered = []
            for o in all_serialized:
                if stage_filter != "all" and str(o["dispatchStage"]) != stage_filter:
                    continue
                if q_filter:
                    hay = f"{o['orderNo']} {o.get('customerName','')} {o.get('phone10','')} {o.get('email','')} {o.get('city','')}".lower()
                    if q_filter not in hay:
                        continue
                filtered.append(o)

            self._send_json(
                200,
                {
                    "ok": True,
                    "stats": {
                        "totalOrders": len(all_serialized),
                        "totalRevenue": total_rev,
                        "pendingDispatch": pending_cnt,
                        "dispatched": dispatched_cnt,
                        "delivered": delivered_cnt,
                    },
                    "orders": filtered,
                },
            )
            return

        self._send_json(404, {"ok": False, "error": "Endpoint not found"})

    def _handle_api_post(self, path: str):
        ip = self._client_ip()
        body = self._read_json()

        if path == "/api/auth/send-otp":
            if not check_rate_limit(ip, "send_otp_ip", max_hits=12, window_sec=60):
                self._send_json(429, {"ok": False, "error": "Too many code requests. Please wait a minute."})
                return
            target = clean_text(body.get("email", ""), 120).lower()
            if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", target):
                self._send_json(400, {"ok": False, "error": "Please enter a valid email address."})
                return
            if not check_rate_limit(target, "send_otp_email", max_hits=5, window_sec=600):
                self._send_json(429, {"ok": False, "error": "Too many codes sent to this email. Please wait a few minutes."})
                return

            code = f"{1000 + secrets.randbelow(9000)}"
            exp = time.time() + OTP_TTL_SECONDS
            with DB_LOCK:
                conn = get_db()
                try:
                    conn.execute(
                        "INSERT OR REPLACE INTO otp_codes (email, code_hash, expires_at, attempts) VALUES (?, ?, ?, 0)",
                        (target, hash_secret(code), exp),
                    )
                    conn.commit()
                finally:
                    conn.close()

            delivered = False
            try:
                delivered = send_gmail_otp(target, code)
            except Exception:
                delivered = False

            if not delivered and not self._is_loopback_dev():
                self._send_json(503, {"ok": False, "error": "Email OTP service is temporarily unavailable."})
                return

            resp = {"ok": True, "ttl": OTP_TTL_SECONDS}
            if not delivered and self._is_loopback_dev():
                resp["previewCode"] = code
            self._send_json(200, resp)
            return

        if path == "/api/auth/verify-otp":
            if not check_rate_limit(ip, "verify_otp_ip", max_hits=20, window_sec=60):
                self._send_json(429, {"ok": False, "error": "Too many attempts. Please wait a minute."})
                return
            target = clean_text(body.get("email", ""), 120).lower()
            entered = re.sub(r"\D", "", str(body.get("code", "")))
            if len(entered) != 4:
                self._send_json(400, {"ok": False, "error": "Please enter the 4-digit code."})
                return
            now_s = time.time()
            now_ms = int(now_s * 1000)
            with DB_LOCK:
                conn = get_db()
                try:
                    row = conn.execute("SELECT * FROM otp_codes WHERE email = ?", (target,)).fetchone()
                    if not row:
                        self._send_json(400, {"ok": False, "error": "Please request a verification code first."})
                        return
                    if now_s > row["expires_at"]:
                        conn.execute("DELETE FROM otp_codes WHERE email = ?", (target,))
                        conn.commit()
                        self._send_json(400, {"ok": False, "expired": True, "error": "Verification code expired (1-minute limit). Click Resend."})
                        return
                    if row["attempts"] >= 5:
                        conn.execute("DELETE FROM otp_codes WHERE email = ?", (target,))
                        conn.commit()
                        self._send_json(400, {"ok": False, "expired": True, "error": "Too many incorrect attempts. Please click Resend."})
                        return
                    if not hmac.compare_digest(row["code_hash"], hash_secret(entered)):
                        conn.execute("UPDATE otp_codes SET attempts = attempts + 1 WHERE email = ?", (target,))
                        conn.commit()
                        self._send_json(400, {"ok": False, "error": "Incorrect verification code."})
                        return

                    conn.execute("DELETE FROM otp_codes WHERE email = ?", (target,))
                    conn.execute(
                        "INSERT OR IGNORE INTO users (email, created_at, updated_at) VALUES (?, ?, ?)",
                        (target, now_ms, now_ms),
                    )
                    token = secrets.token_urlsafe(32)
                    conn.execute(
                        "INSERT INTO sessions (token, email, is_admin, created_at, expires_at) VALUES (?, ?, 0, ?, ?)",
                        (token, target, now_s, now_s + SESSION_TTL_SECONDS),
                    )
                    u = conn.execute("SELECT * FROM users WHERE email = ?", (target,)).fetchone()
                    conn.commit()
                finally:
                    conn.close()

            cookie = self._make_cookie("urbain_session", token, SESSION_TTL_SECONDS)
            self._send_json(
                200,
                {
                    "ok": True,
                    "token": token,
                    "user": {
                        "email": u["email"],
                        "fullName": u["full_name"],
                        "phone10": u["phone10"],
                        "district": u["district"],
                        "area": u["area"],
                        "address": u["address"],
                    },
                },
                set_cookie=cookie,
            )
            return

        if path == "/api/auth/logout":
            with DB_LOCK:
                conn = get_db()
                try:
                    sess = self._get_session_row(conn, require_admin=False)
                    if sess:
                        conn.execute("DELETE FROM sessions WHERE token = ?", (sess["token"],))
                        conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {"ok": True}, set_cookie=self._make_cookie("urbain_session", "", 0))
            return

        if path in ("/api/orders", "/api/admin/pos-order"):
            is_pos = path == "/api/admin/pos-order"
            if not is_pos and not check_rate_limit(ip, "create_order", max_hits=10, window_sec=60):
                self._send_json(429, {"ok": False, "error": "Too many order requests. Please wait a moment."})
                return

            with DB_LOCK:
                conn = get_db()
                try:
                    if is_pos:
                        if not self._get_session_row(conn, require_admin=True):
                            self._send_json(401, {"ok": False, "error": "Admin authentication required."})
                            return
                        email_val = clean_text(body.get("email", ""), 120).lower()
                    else:
                        sess = self._get_session_row(conn, require_admin=False)
                        if not sess:
                            self._send_json(401, {"ok": False, "error": "Verified Contact email session required."})
                            return
                        # Strictly bind order to the authenticated session email (defeats email spoofing)
                        email_val = sess["email"]

                    items_in = body.get("items") if isinstance(body.get("items"), list) else []
                    if not items_in or len(items_in) > 25:
                        self._send_json(400, {"ok": False, "error": "Invalid order items."})
                        return

                    # 100% Server-Side Authoritative Price & Quantity Validation
                    validated_items = []
                    subtotal_num = 0
                    for it in items_in:
                        if not isinstance(it, dict):
                            continue
                        prod = resolve_catalog_product(it.get("handle", ""), it.get("title", ""))
                        if not prod:
                            self._send_json(400, {"ok": False, "error": "Unrecognized product in order."})
                            return
                        try:
                            qty = int(it.get("qty", 1))
                        except (ValueError, TypeError):
                            qty = 0
                        if qty < 1 or qty > 20:
                            self._send_json(400, {"ok": False, "error": "Quantity must be between 1 and 20."})
                            return
                        unit_price = prod["price_num"]
                        subtotal_num += unit_price * qty
                        raw_img = clean_text(it.get("image", ""), 180)
                        safe_img = raw_img if raw_img in prod["images"] else (prod["images"][0] if prod["images"] else "")
                        validated_items.append({
                            "handle": prod["handle"],
                            "title": prod["title"],
                            "color": clean_text(it.get("color", "Signature"), 80) or "Signature",
                            "price_num": unit_price,
                            "qty": qty,
                            "image": safe_img,
                        })

                    if not validated_items:
                        self._send_json(400, {"ok": False, "error": "No valid items in order."})
                        return

                    p10 = normalize_bd_phone10(body.get("phone", "") or body.get("phone10", ""))
                    now_ms = int(time.time() * 1000)
                    dt = datetime.datetime.fromtimestamp(now_ms / 1000.0)
                    date_text = dt.strftime("%d %b %Y")

                    req_no = clean_text(body.get("orderNo", ""), 20).upper()
                    if re.match(r"^URB-\d{6}$", req_no) and not conn.execute("SELECT 1 FROM orders WHERE order_no = ?", (req_no,)).fetchone():
                        order_no = req_no
                    else:
                        order_no = generate_unique_order_no(conn)

                    pay_raw = clean_text(body.get("paymentMethod", ""), 80) or ("In-Store POS" if is_pos else "Cash on Delivery (COD)")
                    channel = "store" if (is_pos or "studio pickup" in pay_raw.lower()) else "online"

                    city = clean_text(body.get("city", ""), 60)
                    if channel == "store":
                        shipping_zone = "Banani Flagship Studio"
                        shipping_fee = 0
                        eta_text = "Completed in Studio"
                    else:
                        req_zone = clean_text(body.get("shippingZone", ""), 40)
                        is_outside = (req_zone == "Outside Dhaka") or (city and city.lower() != "dhaka")
                        shipping_zone = "Outside Dhaka" if is_outside else "Inside Dhaka"
                        shipping_fee = 130 if is_outside else 100
                        eta_text = "3 to 4 business days" if is_outside else "2 to 3 business days"

                    total_num = subtotal_num + shipping_fee
                    stage = 4 if is_pos else 2
                    status_txt = "Completed" if is_pos else "Order Confirmed"
                    cust_name = clean_text(body.get("customerName", ""), 80) or "URBAIN Client"
                    deliv = clean_text(body.get("deliveryAddress", ""), 240) or ("Banani Flagship Studio" if channel == "store" else "")
                    bill = clean_text(body.get("billingAddress", ""), 240) or "Same as shipping address"

                    conn.execute(
                        """
                        INSERT INTO orders (
                            order_no, timestamp, date_text, channel, status, dispatch_stage, dispatched,
                            courier_note, shipping_zone, shipping_fee, subtotal_num, total_num, eta_text,
                            customer_name, phone10, email, city, delivery_address, billing_address, payment_method
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            order_no, now_ms, date_text, channel, status_txt, stage, 1 if stage >= 3 else 0,
                            shipping_zone, shipping_fee, subtotal_num, total_num, eta_text,
                            cust_name, p10, email_val, city, deliv, bill, pay_raw
                        ),
                    )
                    for vit in validated_items:
                        conn.execute(
                            "INSERT INTO order_items (order_no, handle, title, color, price_num, qty, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
                            (order_no, vit["handle"], vit["title"], vit["color"], vit["price_num"], vit["qty"], vit["image"]),
                        )

                    if email_val and "@" in email_val:
                        conn.execute(
                            "INSERT OR IGNORE INTO users (email, created_at, updated_at) VALUES (?, ?, ?)",
                            (email_val, now_ms, now_ms),
                        )
                        conn.execute(
                            """
                            UPDATE users SET
                                full_name = CASE WHEN full_name = '' THEN ? ELSE full_name END,
                                phone10 = CASE WHEN phone10 = '' THEN ? ELSE phone10 END,
                                district = CASE WHEN district = '' THEN ? ELSE district END,
                                area = CASE WHEN area = '' THEN ? ELSE area END,
                                address = CASE WHEN address = '' THEN ? ELSE address END,
                                updated_at = ?
                            WHERE email = ?
                            """,
                            (
                                cust_name if cust_name != "URBAIN Client" else "",
                                p10,
                                city,
                                clean_text(body.get("area", ""), 80),
                                clean_text(body.get("streetAddress", "") or deliv, 200),
                                now_ms,
                                email_val,
                            ),
                        )

                    row = conn.execute("SELECT * FROM orders WHERE order_no = ?", (order_no,)).fetchone()
                    saved = serialize_order(conn, row, mask_pii=False)
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(201, {"ok": True, "order": saved})
            return

        if path == "/api/admin/login":
            if not check_rate_limit(ip, "admin_login", max_hits=5, window_sec=900):
                self._send_json(429, {"ok": False, "error": "Too many failed admin attempts. Locked for 15 minutes."})
                return
            pw = str(body.get("passcode", "")).strip()
            if not hmac.compare_digest(pw, ADMIN_PASSCODE):
                self._send_json(401, {"ok": False, "error": "Invalid Admin Passcode."})
                return
            token = secrets.token_urlsafe(32)
            now_s = time.time()
            with DB_LOCK:
                conn = get_db()
                try:
                    conn.execute(
                        "INSERT INTO sessions (token, email, is_admin, created_at, expires_at) VALUES (?, 'admin@urbain', 1, ?, ?)",
                        (token, now_s, now_s + 7 * 86400),
                    )
                    conn.commit()
                finally:
                    conn.close()
            cookie = self._make_cookie("urbain_admin_session", token, 7 * 86400)
            self._send_json(200, {"ok": True, "token": token}, set_cookie=cookie)
            return

        self._send_json(404, {"ok": False, "error": "Not found"})

    def _handle_profile_update(self):
        body = self._read_json()
        now_ms = int(time.time() * 1000)
        with DB_LOCK:
            conn = get_db()
            try:
                sess = self._get_session_row(conn, require_admin=False)
                if not sess:
                    self._send_json(401, {"ok": False, "error": "Not logged in."})
                    return
                cur_email = sess["email"]
                full_name = clean_text(body.get("fullName", ""), 80)
                p10 = normalize_bd_phone10(body.get("phone10", "") or body.get("phone", ""))
                dist = clean_text(body.get("district", ""), 60)
                area = clean_text(body.get("area", ""), 80)
                addr = clean_text(body.get("address", ""), 220)

                conn.execute(
                    """
                    UPDATE users SET
                        full_name = ?, phone10 = ?, district = ?, area = ?, address = ?, updated_at = ?
                    WHERE email = ?
                    """,
                    (full_name, p10, dist, area, addr, now_ms, cur_email),
                )
                u = conn.execute("SELECT * FROM users WHERE email = ?", (cur_email,)).fetchone()
                conn.commit()
            finally:
                conn.close()
        self._send_json(
            200,
            {
                "ok": True,
                "user": {
                    "email": u["email"],
                    "fullName": u["full_name"],
                    "phone10": u["phone10"],
                    "district": u["district"],
                    "area": u["area"],
                    "address": u["address"],
                },
            },
        )

    def _handle_admin_patch_order(self):
        body = self._read_json()
        order_no = clean_text(body.get("orderNo", ""), 24).upper()
        try:
            stage = max(1, min(4, int(body.get("dispatchStage", 2))))
        except (ValueError, TypeError):
            stage = 2
        courier_note = clean_text(body.get("courierNote", ""), 140)
        stage_status_map = {
            1: "Order Confirmed",
            2: "Atelier Quality Check",
            3: "Dispatched",
            4: "Delivered",
        }
        status_txt = stage_status_map.get(stage, "Order Confirmed")

        with DB_LOCK:
            conn = get_db()
            try:
                if not self._get_session_row(conn, require_admin=True):
                    self._send_json(401, {"ok": False, "error": "Admin authentication required."})
                    return
                row = conn.execute("SELECT * FROM orders WHERE order_no = ?", (order_no,)).fetchone()
                if not row:
                    self._send_json(404, {"ok": False, "error": "Order not found."})
                    return
                conn.execute(
                    "UPDATE orders SET dispatch_stage = ?, dispatched = ?, status = ?, courier_note = ? WHERE order_no = ?",
                    (stage, 1 if stage >= 3 else 0, status_txt, courier_note, order_no),
                )
                updated = conn.execute("SELECT * FROM orders WHERE order_no = ?", (order_no,)).fetchone()
                serialized = serialize_order(conn, updated, mask_pii=False)
                conn.commit()
            finally:
                conn.close()
        self._send_json(200, {"ok": True, "order": serialized})

    def _handle_delete_account(self):
        with DB_LOCK:
            conn = get_db()
            try:
                sess = self._get_session_row(conn, require_admin=False)
                if sess:
                    conn.execute("DELETE FROM users WHERE email = ?", (sess["email"],))
                    conn.execute("DELETE FROM sessions WHERE email = ?", (sess["email"],))
                    conn.commit()
            finally:
                conn.close()
        self._send_json(200, {"ok": True}, set_cookie=self._make_cookie("urbain_session", "", 0))

    # ---------------- STRICT SANDBOXED STATIC & HTTP 206 STREAMING ----------------
    def _serve_static_optimized(self, url_path: str, head_only: bool = False):
        # Block any dotfile/dotdir or private/legacy archive folders immediately
        clean_parts = [p for p in urllib.parse.unquote(url_path).split("/") if p]
        for seg in clean_parts:
            if seg.startswith(".") or seg in ("_legacy_build_scripts", "__pycache__"):
                self.send_error(403, "Forbidden")
                return

        fs_path = self.translate_path(url_path)
        if os.path.isdir(fs_path):
            for idx in ("index.html", "urbain.html"):
                cand = os.path.join(fs_path, idx)
                if os.path.exists(cand):
                    fs_path = cand
                    break

        real_target = os.path.realpath(fs_path)
        if not (real_target == REAL_BASE_DIR or real_target.startswith(REAL_BASE_DIR + os.sep)):
            self.send_error(403, "Forbidden")
            return

        if not os.path.isfile(real_target):
            self.send_error(404, "Not Found")
            return

        basename = os.path.basename(real_target)
        ext = os.path.splitext(basename)[1].lower()
        if basename.startswith(".") or ext not in ALLOWED_PUBLIC_EXTENSIONS or basename in BLOCKED_HTML_FILENAMES:
            self.send_error(403, "Forbidden")
            return

        st = os.stat(real_target)
        size = st.st_size
        mtime = int(st.st_mtime)
        etag = f'"{mtime:x}-{size:x}"'
        ctype, _ = mimetypes.guess_type(real_target)
        ctype = ctype or "application/octet-stream"

        if "/extracted_assets/" in url_path or "/social_logos/" in url_path:
            cache_hdr = "public, max-age=31536000, immutable"
        elif ext in (".js", ".css", ".svg"):
            cache_hdr = "public, max-age=3600, must-revalidate"
        else:
            cache_hdr = "no-cache"

        if self.headers.get("If-None-Match") == etag and "Range" not in self.headers:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_hdr)
            self._add_security_headers()
            self.end_headers()
            return

        range_hdr = self.headers.get("Range", "")
        if range_hdr.startswith("bytes=") and size > 0:
            m = re.match(r"bytes=(\d*)-(\d*)", range_hdr)
            if m:
                start = int(m.group(1)) if m.group(1) else 0
                end = int(m.group(2)) if m.group(2) else size - 1
                start = max(0, min(start, size - 1))
                end = max(start, min(end, size - 1))
                chunk_len = end - start + 1

                self.send_response(206)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                self.send_header("Content-Length", str(chunk_len))
                self.send_header("ETag", etag)
                self.send_header("Cache-Control", cache_hdr)
                self._add_security_headers()
                self.end_headers()
                if not head_only:
                    with open(real_target, "rb") as f:
                        f.seek(start)
                        rem = chunk_len
                        while rem > 0:
                            buf = f.read(min(65536, rem))
                            if not buf:
                                break
                            try:
                                self.wfile.write(buf)
                            except BrokenPipeError:
                                break
                            rem -= len(buf)
                return

        accept_enc = self.headers.get("Accept-Encoding", "")
        if "gzip" in accept_enc and ext in (".html", ".js", ".css", ".svg") and size > 512:
            with open(real_target, "rb") as f:
                raw_bytes = f.read()
            gz_buf = io.BytesIO()
            with gzip.GzipFile(fileobj=gz_buf, mode="wb", compresslevel=6) as gz:
                gz.write(raw_bytes)
            compressed = gz_buf.getvalue()
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(compressed)))
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_hdr)
            self._add_security_headers()
            self.end_headers()
            if not head_only:
                try:
                    self.wfile.write(compressed)
                except BrokenPipeError:
                    pass
            return

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(size))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", cache_hdr)
        self._add_security_headers()
        self.end_headers()
        if not head_only:
            with open(real_target, "rb") as f:
                try:
                    shutil.copyfileobj(f, self.wfile, length=65536)
                except BrokenPipeError:
                    pass


class UrbainThreadingServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 256


if __name__ == "__main__":
    init_db()
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with UrbainThreadingServer(("0.0.0.0", args.port), UrbainProductionHandler) as httpd:
        print(f"URBAIN Hardened Production Server listening on http://localhost:{args.port} ({len(AUTHORITATIVE_CATALOG)} catalog items enforced)")
        httpd.serve_forever()

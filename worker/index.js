/* Raza Masjid Ghanghori — Cloudflare Worker API + D1
 * Endpoints:
 *   GET  /api/settings                 (public)
 *   PUT  /api/settings                 (admin)
 *   GET  /api/donations                (public)
 *   POST /api/donations                (admin)
 *   PUT  /api/donations/:id            (admin)
 *   DELETE /api/donations/:id          (admin)
 *   GET/POST/PUT/DELETE /api/expenses  (same pattern)
 *   GET/POST/PUT/DELETE /api/announcements (same pattern)
 *   GET/POST/PUT/DELETE /api/ledgers  (har ledger ek alag page; naam editable)
 *   Donations/expenses carry ledger_id (default 1 = Main Ledger).
 *   GET  /api/admin/status             -> { setup_needed: bool }
 *   POST /api/admin/setup              { username, password } — only when no admin exists
 *   POST /api/admin/login              { username, password } -> { token }
 * Auth: Bearer token, stateless. Token = base64(payload).signature
 *   payload = username|expiryUnix ; signature = SHA-256(username|expiry|password_hash|TOKEN_SECRET)
 * Password storage: SHA-256(salt + password), salt = random 16 bytes hex. Never plaintext.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}
function err(message, status = 400) { return json({ error: message }, status); }

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomHex(nBytes) {
  const a = new Uint8Array(nBytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hashPassword(password, salt) { return sha256Hex(salt + ":" + password); }

async function makeToken(env, admin) {
  const expiry = Math.floor(Date.now() / 1000) + 7 * 24 * 3600; // 7 days
  const payload = `${admin.username}|${expiry}`;
  const sig = await sha256Hex(`${payload}|${admin.password_hash}|${env.TOKEN_SECRET || "change-me"}`);
  return btoa(payload) + "." + sig;
}

async function verifyToken(env, req) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7);
  const dot = token.lastIndexOf(".");
  if (dot < 0) return null;
  let payload;
  try { payload = atob(token.slice(0, dot)); } catch { return null; }
  const [username, expiryStr] = payload.split("|");
  const expiry = parseInt(expiryStr, 10);
  if (!username || !expiry || expiry < Math.floor(Date.now() / 1000)) return null;
  const admin = await env.DB.prepare("SELECT * FROM admins WHERE username = ?").bind(username).first();
  if (!admin) return null;
  const expect = await sha256Hex(`${payload}|${admin.password_hash}|${env.TOKEN_SECRET || "change-me"}`);
  if (expect !== token.slice(dot + 1)) return null;
  return admin;
}

async function requireAdmin(env, req) {
  const admin = await verifyToken(env, req);
  if (!admin) return null;
  return admin;
}

async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}
function validAmount(n) { return Number.isInteger(n) && n > 0 && n <= 100000000; }
function validDate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s); }
function validTime(s) { return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
// URL naam (slug): /ledger/<slug> — sirf chhote English akshar, number, hyphen.
function slugify(text) {
  return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
function validSlug(slug) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 60; }
async function uniqueSlug(env, wanted, excludeId) {
  let slug = wanted || "ledger";
  for (let i = 2; ; i++) {
    const row = await env.DB.prepare("SELECT id FROM ledgers WHERE slug = ?").bind(slug).first();
    if (!row || row.id === excludeId) return slug;
    slug = `${wanted}-${i}`;
  }
}
async function validLedgerId(env, v) {
  const id = Number.isInteger(v) && v > 0 ? v : 1;
  const row = await env.DB.prepare("SELECT id FROM ledgers WHERE id = ?").bind(id).first();
  return row ? id : null;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (path === "/" || path === "/api") return json({ ok: true, service: "raza-masjid-api" });

    try {
      // ---- Admin status / setup / login ----
      if (path === "/api/admin/status" && req.method === "GET") {
        const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM admins").first();
        return json({ setup_needed: (row?.c || 0) === 0 });
      }

      if (path === "/api/admin/setup" && req.method === "POST") {
        const { username, password } = await readBody(req);
        if (!username || typeof username !== "string" || username.trim().length < 3) return err("Username kam se kam 3 characters ka ho", 400);
        if (!password || typeof password !== "string" || password.length < 8) return err("Password kam se kam 8 characters ka ho", 400);
        const existing = await env.DB.prepare("SELECT COUNT(*) AS c FROM admins").first();
        if ((existing?.c || 0) > 0) return err("Admin pehle se set hai. Login karein.", 403);
        const salt = randomHex(16);
        const hash = await hashPassword(password, salt);
        await env.DB.prepare("INSERT INTO admins (username, password_hash, salt) VALUES (?, ?, ?)")
          .bind(username.trim(), hash, salt).run();
        const admin = await env.DB.prepare("SELECT * FROM admins WHERE username = ?").bind(username.trim()).first();
        return json({ ok: true, token: await makeToken(env, admin) });
      }

      if (path === "/api/admin/login" && req.method === "POST") {
        const { username, password } = await readBody(req);
        if (!username || !password) return err("Username aur password dein", 400);
        const admin = await env.DB.prepare("SELECT * FROM admins WHERE username = ?").bind(String(username).trim()).first();
        if (!admin) return err("Galat username ya password", 401);
        const hash = await hashPassword(String(password), admin.salt);
        if (hash !== admin.password_hash) return err("Galat username ya password", 401);
        return json({ ok: true, token: await makeToken(env, admin), username: admin.username });
      }

      // ---- Settings ----
      if (path === "/api/settings" && req.method === "GET") {
        const s = await env.DB.prepare("SELECT * FROM settings WHERE id = 1").first();
        return json(s || {});
      }
      if (path === "/api/settings" && req.method === "PUT") {
        if (!(await requireAdmin(env, req))) return err("Login zaroori hai", 401);
        const b = await readBody(req);
        const fields = ["masjid_name", "village", "about", "phone", "address"];
        for (const f of ["fajr", "zohar", "asr", "maghrib", "isha", "jumuah"]) {
          if (b[f] !== undefined && !validTime(b[f])) return err(`Galat time: ${f} (HH:MM format)`, 400);
        }
        const cur = await env.DB.prepare("SELECT * FROM settings WHERE id = 1").first();
        const next = { ...cur, ...b };
        await env.DB.prepare(
          `UPDATE settings SET masjid_name=?, village=?, about=?, phone=?, address=?,
           fajr=?, zohar=?, asr=?, maghrib=?, isha=?, jumuah=?, updated_at=datetime('now') WHERE id=1`)
          .bind(next.masjid_name, next.village, next.about || "", next.phone || "", next.address || "",
            next.fajr, next.zohar, next.asr, next.maghrib, next.isha, next.jumuah).run();
        return json({ ok: true });
      }

      // ---- Ledgers: har naye chanda project ka alag ledger page ----
      const lm = path.match(/^\/api\/ledgers(?:\/(\d+))?$/);
      if (lm) {
        const id = lm[1] ? parseInt(lm[1], 10) : null;
        if (req.method === "GET" && !id) {
          const rows = await env.DB.prepare("SELECT * FROM ledgers ORDER BY id ASC").all();
          return json(rows.results || []);
        }
        if (!(await requireAdmin(env, req))) return err("Login zaroori hai", 401);
        const b = await readBody(req);
        if (req.method === "POST") {
          const title = typeof b.title === "string" ? b.title.trim() : "";
          if (!title) return err("Ledger ka naam dein", 400);
          if (title.length > 120) return err("Ledger ka naam bahut lamba hai", 400);
          let slug = slugify(b.slug || "");
          if (b.slug && !validSlug(slug)) return err("URL naam sirf English akshar, number aur hyphen me ho", 400);
          if (!slug) slug = slugify(title);
          slug = await uniqueSlug(env, slug || "ledger", null);
          const r = await env.DB.prepare("INSERT INTO ledgers (title, slug, description) VALUES (?, ?, ?)")
            .bind(title, slug, String(b.description || "").slice(0, 500)).run();
          return json({ ok: true, id: r.meta.last_row_id, slug }, 201);
        }
        if (req.method === "PUT" && id) {
          const title = typeof b.title === "string" ? b.title.trim() : "";
          if (!title) return err("Ledger ka naam dein", 400);
          if (title.length > 120) return err("Ledger ka naam bahut lamba hai", 400);
          const cur = await env.DB.prepare("SELECT id, slug FROM ledgers WHERE id = ?").bind(id).first();
          if (!cur) return err("Ledger nahi mila", 404);
          let slug = cur.slug;
          if (b.slug !== undefined && String(b.slug).trim() !== "") {
            slug = slugify(b.slug);
            if (!validSlug(slug)) return err("URL naam sirf English akshar, number aur hyphen me ho", 400);
            const taken = await env.DB.prepare("SELECT id FROM ledgers WHERE slug = ? AND id != ?").bind(slug, id).first();
            if (taken) return err("Ye URL naam pehle se kisi ledger ka hai", 400);
          }
          await env.DB.prepare("UPDATE ledgers SET title=?, slug=?, description=?, updated_at=datetime('now') WHERE id=?")
            .bind(title, slug, String(b.description || "").slice(0, 500), id).run();
          return json({ ok: true, slug });
        }
        if (req.method === "DELETE" && id) {
          if (id === 1) return err("Main Ledger delete nahi ho sakta", 400);
          const used = await env.DB.prepare(
            "SELECT (SELECT COUNT(*) FROM donations WHERE ledger_id=?) + (SELECT COUNT(*) FROM expenses WHERE ledger_id=?) AS c")
            .bind(id, id).first();
          if ((used?.c || 0) > 0) return err("Is ledger me entries hain. Pehle entries delete ya dusre ledger me move karo.", 400);
          await env.DB.prepare("DELETE FROM ledgers WHERE id = ?").bind(id).run();
          return json({ ok: true });
        }
        return err("Method not allowed", 405);
      }

      // ---- Generic CRUD for donations / expenses / announcements ----
      const m = path.match(/^\/api\/(donations|expenses|announcements)(?:\/(\d+))?$/);
      if (m) {
        const table = m[1];
        const id = m[2] ? parseInt(m[2], 10) : null;

        if (req.method === "GET" && !id) {
          const ledgerId = parseInt(url.searchParams.get("ledger_id") || "", 10);
          if ((table === "donations" || table === "expenses") && ledgerId > 0) {
            const rows = await env.DB.prepare(`SELECT * FROM ${table} WHERE ledger_id = ? ORDER BY date DESC, id DESC`).bind(ledgerId).all();
            return json(rows.results || []);
          }
          const rows = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY date DESC, id DESC`).all();
          return json(rows.results || []);
        }
        // All writes need admin
        if (!(await requireAdmin(env, req))) return err("Login zaroori hai", 401);
        const b = await readBody(req);

        if (req.method === "POST") {
          if (table === "donations") {
            if (!validAmount(b.amount)) return err("Amount sahi dein (₹1 ya zyada)", 400);
            if (!validDate(b.date)) return err("Date YYYY-MM-DD format me dein", 400);
            const ledgerId = await validLedgerId(env, b.ledger_id);
            if (!ledgerId) return err("Ledger nahi mila", 400);
            const r = await env.DB.prepare(
              "INSERT INTO donations (ledger_id, donor_name, amount, date, method, note) VALUES (?, ?, ?, ?, ?, ?)")
              .bind(ledgerId, b.donor_name || "Anonymous", b.amount, b.date, b.method || "Cash", b.note || "").run();
            return json({ ok: true, id: r.meta.last_row_id }, 201);
          }
          if (table === "expenses") {
            if (!b.title) return err("Kharcha ka title dein", 400);
            if (!validAmount(b.amount)) return err("Amount sahi dein", 400);
            if (!validDate(b.date)) return err("Date YYYY-MM-DD format me dein", 400);
            const ledgerId = await validLedgerId(env, b.ledger_id);
            if (!ledgerId) return err("Ledger nahi mila", 400);
            const r = await env.DB.prepare(
              "INSERT INTO expenses (ledger_id, title, category, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)")
              .bind(ledgerId, b.title, b.category || "Misc", b.amount, b.date, b.note || "").run();
            return json({ ok: true, id: r.meta.last_row_id }, 201);
          }
          if (!b.title) return err("Title dein", 400);
          if (!validDate(b.date)) return err("Date YYYY-MM-DD format me dein", 400);
          const r = await env.DB.prepare("INSERT INTO announcements (title, body, date) VALUES (?, ?, ?)")
            .bind(b.title, b.body || "", b.date).run();
          return json({ ok: true, id: r.meta.last_row_id }, 201);
        }

        if (req.method === "PUT" && id) {
          if (table === "donations") {
            if (!validAmount(b.amount)) return err("Amount sahi dein", 400);
            const ledgerId = await validLedgerId(env, b.ledger_id);
            if (!ledgerId) return err("Ledger nahi mila", 400);
            await env.DB.prepare("UPDATE donations SET ledger_id=?, donor_name=?, amount=?, date=?, method=?, note=? WHERE id=?")
              .bind(ledgerId, b.donor_name || "Anonymous", b.amount, b.date, b.method || "Cash", b.note || "", id).run();
          } else if (table === "expenses") {
            if (!b.title || !validAmount(b.amount)) return err("Title aur amount sahi dein", 400);
            const ledgerId = await validLedgerId(env, b.ledger_id);
            if (!ledgerId) return err("Ledger nahi mila", 400);
            await env.DB.prepare("UPDATE expenses SET ledger_id=?, title=?, category=?, amount=?, date=?, note=? WHERE id=?")
              .bind(ledgerId, b.title, b.category || "Misc", b.amount, b.date, b.note || "", id).run();
          } else {
            if (!b.title) return err("Title dein", 400);
            await env.DB.prepare("UPDATE announcements SET title=?, body=?, date=? WHERE id=?")
              .bind(b.title, b.body || "", b.date, id).run();
          }
          return json({ ok: true });
        }

        if (req.method === "DELETE" && id) {
          await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
          return json({ ok: true });
        }
        return err("Method not allowed", 405);
      }

      return err("Not found", 404);
    } catch (e) {
      return err("Server error: " + (e?.message || "unknown"), 500);
    }
  },
};

import { SEED_DATA } from "./data";
import type { Announcement, Donation, Expense, LedgerBook, MasjidData, Settings } from "./types";

// API layer: talks to the Cloudflare Worker when NEXT_PUBLIC_API_URL is set,
// otherwise falls back to seed data + localStorage (demo mode, this browser only).
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
export const IS_LIVE = API_URL.length > 0;

// Seed changed 2026-11-28 (labels + Friday announcements copied from the
// public copy) — v2 key forces every browser to re-seed from the new seed;
// amounts/dates are unchanged, so no real hisaab is lost. Admin login lives
// in a separate key (rm-admin-v1) and is NOT affected.
export const LS_DATA = "rm-data-v2";
const LS_TOKEN = "rm-token";
// One fixed admin for the whole site (HRK order 2026-11-29): the same
// username + password work on every device — no per-device setup form.
// Password is stored as a salted SHA-256 hash, never in plaintext.
const DEFAULT_ADMIN = {
  username: "admin",
  salt: "noori-masjid-admin",
  hash: "beda3853533bb28a1371c143d13bdea8e5add7d83616e9518d2c72c5b4a52cc1", // sha256("noori-masjid-admin:Kingkhan786")
};
const LS_ADMIN = "rm-admin-v1"; // demo mode only: { username, salt, hash } (legacy per-device setup, no longer used)

// Purana demo data (bina ledgers ke) bhi chal jaye: Main Ledger jod do aur
// bina ledger_id wali entries ko usi me daal do.
export function normalizeData(data: MasjidData): MasjidData {
  const ledgers = (Array.isArray(data.ledgers) && data.ledgers.length
    ? data.ledgers
    : [{ id: 1, slug: "main-ledger", title: "Main Ledger", description: "Masjid ka main chanda-kharcha hisaab" }]
  ).map((l) => ({ ...l, slug: l.slug || (l.id === 1 ? "main-ledger" : `ledger-${l.id}`) }));
  return {
    ...data,
    ledgers,
    donations: (data.donations || []).map((d) => ({ ...d, ledger_id: d.ledger_id || 1 })),
    expenses: (data.expenses || []).map((e) => ({ ...e, ledger_id: e.ledger_id || 1 })),
    announcements: data.announcements || [],
  };
}

function lsRead(): MasjidData {
  try {
    const raw = localStorage.getItem(LS_DATA);
    if (raw) return normalizeData(JSON.parse(raw) as MasjidData);
  } catch { /* ignore */ }
  return structuredClone(SEED_DATA);
}
function lsWrite(data: MasjidData) {
  try { localStorage.setItem(LS_DATA, JSON.stringify(data)); } catch { /* ignore */ }
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomHex(n: number): string {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function apiFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem(LS_TOKEN);
  const res = await fetch(`${API_URL}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data;
}

export async function loadData(): Promise<MasjidData> {
  if (!IS_LIVE) return lsRead();
  const [settings, donations, expenses, announcements] = await Promise.all([
    apiFetch("/api/settings"),
    apiFetch("/api/donations"),
    apiFetch("/api/expenses"),
    apiFetch("/api/announcements"),
  ]);
  // Ledgers alag se: agar purana Worker ho to site Main Ledger ke saath chalti rahe.
  let ledgers: LedgerBook[] = [];
  try { ledgers = await apiFetch("/api/ledgers"); } catch { ledgers = []; }
  return normalizeData({ settings, ledgers, donations, expenses, announcements });
}

export async function adminStatus(): Promise<{ setup_needed: boolean }> {
  if (!IS_LIVE) {
    // One fixed admin — setup is never needed, the login page always shows.
    return { setup_needed: false };
  }
  return apiFetch("/api/admin/status");
}

export async function adminSetup(username: string, password: string): Promise<void> {
  if (!IS_LIVE) {
    const salt = randomHex(16);
    const hash = await sha256Hex(`${salt}:${password}`);
    localStorage.setItem(LS_ADMIN, JSON.stringify({ username, salt, hash }));
    localStorage.setItem(LS_TOKEN, `demo-${randomHex(16)}`);
    return;
  }
  const r = await apiFetch("/api/admin/setup", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  if (r.token) localStorage.setItem(LS_TOKEN, r.token);
}

export async function adminLogin(username: string, password: string): Promise<void> {
  if (!IS_LIVE) {
    // One fixed admin for every device.
    const hash = await sha256Hex(`${DEFAULT_ADMIN.salt}:${password}`);
    if (username !== DEFAULT_ADMIN.username || hash !== DEFAULT_ADMIN.hash) {
      throw new Error("Wrong username or password");
    }
    localStorage.setItem(LS_TOKEN, `demo-${randomHex(16)}`);
    return;
  }
  const r = await apiFetch("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  if (r.token) localStorage.setItem(LS_TOKEN, r.token);
}

export function logout() {
  localStorage.removeItem(LS_TOKEN);
}

export function isLoggedIn(): boolean {
  return !!localStorage.getItem(LS_TOKEN);
}

// ---- CRUD (live API or localStorage) ----
type Table = "donations" | "expenses" | "announcements" | "ledgers";

async function crud<T extends { id: number }>(table: Table, method: "POST" | "PUT" | "DELETE", body?: Record<string, unknown>, id?: number): Promise<T | null> {
  if (IS_LIVE) {
    const path = id ? `/api/${table}/${id}` : `/api/${table}`;
    const r = await apiFetch(path, { method, body: body ? JSON.stringify(body) : undefined });
    return (r as T) ?? null;
  }
  const data = lsRead();
  const list = data[table] as unknown as T[];
  if (method === "POST") {
    const nextId = list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    const item = { ...(body as T), id: nextId };
    list.unshift(item);
    lsWrite(data);
    return item;
  }
  if (method === "PUT" && id !== undefined) {
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) { list[i] = { ...list[i], ...(body as Partial<T>) }; lsWrite(data); }
    return list[i] ?? null;
  }
  if (method === "DELETE" && id !== undefined) {
    data[table] = list.filter((x) => x.id !== id) as never;
    lsWrite(data);
    return null;
  }
  return null;
}

export const addDonation = (d: Omit<Donation, "id">) => crud<Donation>("donations", "POST", d as unknown as Record<string, unknown>);
export const updateDonation = (id: number, d: Omit<Donation, "id">) => crud<Donation>("donations", "PUT", d as unknown as Record<string, unknown>, id);
export const deleteDonation = (id: number) => crud<Donation>("donations", "DELETE", undefined, id);
export const addExpense = (e: Omit<Expense, "id">) => crud<Expense>("expenses", "POST", e as unknown as Record<string, unknown>);
export const updateExpense = (id: number, e: Omit<Expense, "id">) => crud<Expense>("expenses", "PUT", e as unknown as Record<string, unknown>, id);
export const deleteExpense = (id: number) => crud<Expense>("expenses", "DELETE", undefined, id);
export const addAnnouncement = (a: Omit<Announcement, "id">) => crud<Announcement>("announcements", "POST", a as unknown as Record<string, unknown>);
export const updateAnnouncement = (id: number, a: Omit<Announcement, "id">) => crud<Announcement>("announcements", "PUT", a as unknown as Record<string, unknown>, id);
export const deleteAnnouncement = (id: number) => crud<Announcement>("announcements", "DELETE", undefined, id);

export const addLedger = (l: Omit<LedgerBook, "id">) => crud<LedgerBook>("ledgers", "POST", l as unknown as Record<string, unknown>);
export const updateLedger = (id: number, l: Omit<LedgerBook, "id">) => crud<LedgerBook>("ledgers", "PUT", l as unknown as Record<string, unknown>, id);
export const deleteLedger = (id: number) => crud<LedgerBook>("ledgers", "DELETE", undefined, id);

export async function saveSettings(s: Settings): Promise<void> {
  if (IS_LIVE) {
    await apiFetch("/api/settings", { method: "PUT", body: JSON.stringify(s) });
    return;
  }
  const data = lsRead();
  data.settings = s;
  lsWrite(data);
}

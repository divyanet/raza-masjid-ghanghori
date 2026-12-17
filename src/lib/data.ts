import type { MasjidData } from "./types";

// Seed data — EXACTLY the same as seed.sql in the repo root.
// Real entries (HRK, 2026-11-28): as entered in the preview Ledger.
// Donations: 3120 + 12600 + 2970 + 3180 + 3680 + 2750 + 4000 + 144581 = 176881
// Expenses:  6500 + 500 = 7000
// Balance: 176881 - 7000 = 169881
export const SEED_DATA: MasjidData = {
  settings: {
    masjid_name: "Noori Masjid Ghanghori",
    village: "Ghanghori",
    about:
      "Noori Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu'ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.",
    phone: "",
    address: "Village Ghanghori",
    fajr: "05:30",
    zohar: "13:30",
    asr: "16:45",
    maghrib: "18:10",
    isha: "19:45",
    jumuah: "13:45",
  },
  ledgers: [
    { id: 1, slug: "main-ledger", title: "Main Ledger", description: "Masjid ka main chanda-kharcha hisaab" },
  ],
  donations: [
    { id: 1, ledger_id: 1, donor_name: "Juma", amount: 3120, date: "2026-10-30", method: "Cash", note: "" },
    { id: 2, ledger_id: 1, donor_name: "Sallu Khan ne Diye", amount: 12600, date: "2026-11-06", method: "Cash", note: "Pichli Dhadi Ke" },
    { id: 3, ledger_id: 1, donor_name: "Juma", amount: 2970, date: "2026-11-06", method: "Cash", note: "" },
    { id: 4, ledger_id: 1, donor_name: "Juma", amount: 3180, date: "2026-11-13", method: "Cash", note: "" },
    { id: 5, ledger_id: 1, donor_name: "Juma", amount: 3680, date: "2026-11-20", method: "Cash", note: "" },
    { id: 6, ledger_id: 1, donor_name: "Juma", amount: 2750, date: "2026-11-27", method: "Cash", note: "" },
    { id: 7, ledger_id: 1, donor_name: "Nikah", amount: 4000, date: "2026-11-27", method: "Cash", note: "Maiser Dukandar Ladki" },
    { id: 8, ledger_id: 1, donor_name: "Sally Khan Ne Diye", amount: 144581, date: "2026-11-27", method: "Cash", note: "" },
  ],
  expenses: [
    { id: 1, ledger_id: 1, title: "Generator Shade", category: "Construction", amount: 6500, date: "2026-11-27", note: "जनरेटर की छत और जीने की रेलिंग" },
    { id: 2, ledger_id: 1, title: "Notice White Board", category: "Construction", amount: 500, date: "2026-11-27", note: "" },
  ],
  announcements: [
    { id: 1, title: "Jumuah Namaz", body: "Aaj Jumuah hai — namaz 1:45 PM par hai. Waqt par aayein.", date: "2026-11-27" },
    { id: 2, title: "Generator Shade", body: "Generator ke shade aur zeene ki railing ka kaam chal raha hai — ₹6,500 kharcha hua hai.", date: "2026-11-27" },
  ],
};

export function totals(data: MasjidData) {
  const totalDonations = data.donations.reduce((s, d) => s + d.amount, 0);
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  return { totalDonations, totalExpenses, balance: totalDonations - totalExpenses };
}

// One ledger book (WordPress page/post jaisa): har naye chanda project ka
// apna alag ledger. Entries ledger_id se bandhi hoti hain; purani entries
// sab Main Ledger (id 1) me hain.
export const DEFAULT_LEDGER_ID = 1;

export function ledgerData(data: MasjidData, ledgerId: number): MasjidData {
  return {
    ...data,
    donations: data.donations.filter((d) => (d.ledger_id || DEFAULT_LEDGER_ID) === ledgerId),
    expenses: data.expenses.filter((e) => (e.ledger_id || DEFAULT_LEDGER_ID) === ledgerId),
  };
}

export function ledgerTotals(data: MasjidData, ledgerId: number) {
  return totals(ledgerData(data, ledgerId));
}

export function categoryBreakdown(expenses: MasjidData["expenses"]) {
  const map = new Map<string, number>();
  for (const e of expenses) map.set(e.category, (map.get(e.category) || 0) + e.amount);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function monthTotals(donations: MasjidData["donations"], expenses: MasjidData["expenses"]) {
  const map = new Map<string, { donations: number; expenses: number }>();
  for (const d of donations) {
    const m = d.date.slice(0, 7);
    const cur = map.get(m) || { donations: 0, expenses: 0 };
    cur.donations += d.amount;
    map.set(m, cur);
  }
  for (const e of expenses) {
    const m = e.date.slice(0, 7);
    const cur = map.get(m) || { donations: 0, expenses: 0 };
    cur.expenses += e.amount;
    map.set(m, cur);
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

// ---- Ledger (bahi-khata): donations + expenses in ONE date-wise list ----
// Chanda (+) = donation, Kharcha (-) = expense. Running balance is computed
// oldest-first, then the list is returned newest-first for display — the
// balance shown on a row is the balance AFTER that entry.
export interface LedgerEntry {
  kind: "donation" | "expense";
  id: number;
  ledger_id: number;
  date: string;
  label: string;
  detail: string; // donation method (Cash/UPI/Bank) or expense category
  amount: number; // always positive; kind decides + / -
  note: string;
  balanceAfter: number;
}

export function buildLedger(data: MasjidData): LedgerEntry[] {
  const rows: Omit<LedgerEntry, "balanceAfter">[] = [
    ...data.donations.map((d) => ({
      kind: "donation" as const, id: d.id, ledger_id: d.ledger_id || 1, date: d.date, label: d.donor_name,
      detail: d.method, amount: d.amount, note: d.note,
    })),
    ...data.expenses.map((e) => ({
      kind: "expense" as const, id: e.id, ledger_id: e.ledger_id || 1, date: e.date, label: e.title,
      detail: e.category, amount: e.amount, note: e.note,
    })),
  ];
  // Oldest first (same date: donations before expenses, then id order).
  rows.sort((a, b) =>
    a.date.localeCompare(b.date) ||
    (a.kind === b.kind ? a.id - b.id : a.kind === "donation" ? -1 : 1)
  );
  let balance = 0;
  const withBalance = rows.map((r) => {
    balance += r.kind === "donation" ? r.amount : -r.amount;
    return { ...r, balanceAfter: balance };
  });
  return withBalance.reverse(); // newest first
}

// ---- Date helpers (public-copy presentation) ----
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

export function formatMonthKey(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[(m || 1) - 1].slice(0, 3)} ${String(y).slice(2)}`;
}

export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[(m || 1) - 1].slice(0, 3)} ${y}`;
}

export function latestEntryDate(data: MasjidData): string {
  const dates = [...data.donations.map((d) => d.date), ...data.expenses.map((e) => e.date)];
  return dates.sort().pop() || new Date().toISOString().slice(0, 10);
}

export interface CategoryGroup { label: string; amount: number; amounts: number[]; kind: "donation" | "expense" }

export interface MonthRow { key: string; label: string; donations: number; expenses: number }

// Hisaab "Category-wise" rows (public copy): donation groups by donor (+ note),
// in first-appearance order, then expense groups by category
// ("Construction — Generator Shade + Notice White Board").
export function categoryGroups(data: MasjidData): CategoryGroup[] {
  const groups: CategoryGroup[] = [];
  const index = new Map<string, CategoryGroup>();
  const chronological = [...buildLedger(data)].reverse();
  for (const e of chronological) {
    if (e.kind !== "donation") continue;
    const label = e.note ? `${e.label} — ${e.note}` : e.label;
    let g = index.get(`d:${label}`);
    if (!g) { g = { label, amount: 0, amounts: [], kind: "donation" }; index.set(`d:${label}`, g); groups.push(g); }
    g.amount += e.amount;
    g.amounts.push(e.amount);
  }
  const expByCat = new Map<string, { titles: string[]; amount: number; amounts: number[] }>();
  for (const e of chronological) {
    if (e.kind !== "expense") continue;
    const cur = expByCat.get(e.detail) || { titles: [], amount: 0, amounts: [] };
    if (!cur.titles.includes(e.label)) cur.titles.push(e.label);
    cur.amount += e.amount;
    cur.amounts.push(e.amount);
    expByCat.set(e.detail, cur);
  }
  for (const [cat, v] of expByCat) {
    groups.push({ label: `${cat} — ${v.titles.join(" + ")}`, amount: v.amount, amounts: v.amounts, kind: "expense" });
  }
  return groups;
}

// Last `count` months ending at the latest entry month, including zero months
// (public copy shows Nov + Oct + Sep + Aug 2026, zeros included).
export function recentMonthTotals(
  donations: MasjidData["donations"], expenses: MasjidData["expenses"], count = 4,
): MonthRow[] {
  const map = new Map(monthTotals(donations, expenses));
  const latest = [...donations.map((d) => d.date), ...expenses.map((e) => e.date)].sort().pop()
    || new Date().toISOString().slice(0, 10);
  const [y0, m0] = latest.slice(0, 7).split("-").map(Number);
  const out: MonthRow[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(y0, m0 - 1 - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const v = map.get(key) || { donations: 0, expenses: 0 };
    out.push({ key, label: formatMonthKey(key), ...v });
  }
  return out;
}

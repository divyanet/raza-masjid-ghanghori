import type { MasjidData } from "./types";

// Seed data — EXACTLY the same as seed.sql in the repo root.
// Real entries (HRK, 2026-11-28): as entered in the preview Ledger.
// Donations: 3120 + 12600 + 2970 + 3180 + 3680 + 2750 + 4000 + 144581 = 176881
// Expenses:  6500 + 500 = 7000
// Balance: 176881 - 7000 = 169881
export const SEED_DATA: MasjidData = {
  settings: {
    masjid_name: "Raza Masjid Ghanghori",
    village: "Ghanghori",
    about:
      "Raza Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu'ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.",
    phone: "",
    address: "Village Ghanghori",
    fajr: "05:30",
    zohar: "13:30",
    asr: "16:45",
    maghrib: "18:10",
    isha: "19:45",
    jumuah: "13:45",
  },
  donations: [
    { id: 1, donor_name: "Juma", amount: 3120, date: "2026-10-30", method: "Cash", note: "" },
    { id: 2, donor_name: "Sallu Khan ne Diye — Pichli Dhadi Ke", amount: 12600, date: "2026-11-06", method: "Cash", note: "" },
    { id: 3, donor_name: "Juma", amount: 2970, date: "2026-11-06", method: "Cash", note: "" },
    { id: 4, donor_name: "Juma", amount: 3180, date: "2026-11-13", method: "Cash", note: "" },
    { id: 5, donor_name: "Juma", amount: 3680, date: "2026-11-20", method: "Cash", note: "" },
    { id: 6, donor_name: "Juma", amount: 2750, date: "2026-11-27", method: "Cash", note: "" },
    { id: 7, donor_name: "Nikah — Maiser Dukandar Ladki", amount: 4000, date: "2026-11-27", method: "Cash", note: "" },
    { id: 8, donor_name: "Sally Khan Ne Diye", amount: 144581, date: "2026-11-27", method: "Cash", note: "" },
  ],
  expenses: [
    { id: 1, title: "Generator Shade", category: "Construction", amount: 6500, date: "2026-11-27", note: "जनरेटर की छत और जीने की रेलिंग" },
    { id: 2, title: "Notice White Board", category: "Construction", amount: 500, date: "2026-11-27", note: "" },
  ],
  announcements: [
    { id: 1, title: "Placeholder — Jumu'ah ki namaz 1:00 PM par hogi", body: "Jumu'ah ki namaz dopahar 1 baje hogi. Sabhi hazraat waqt par tashreef layein.", date: "2026-11-21" },
    { id: 2, title: "Placeholder — Masjid hisaab ab online hai", body: "Chanda aur kharcha ka poora hisaab ab is website ke Hisaab page par dekh sakte hain.", date: "2026-11-21" },
  ],
};

export function totals(data: MasjidData) {
  const totalDonations = data.donations.reduce((s, d) => s + d.amount, 0);
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  return { totalDonations, totalExpenses, balance: totalDonations - totalExpenses };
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
// Jama (+) = donation, Kharcha (-) = expense. Running balance is computed
// oldest-first, then the list is returned newest-first for display — the
// balance shown on a row is the balance AFTER that entry.
export interface LedgerEntry {
  kind: "donation" | "expense";
  id: number;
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
      kind: "donation" as const, id: d.id, date: d.date, label: d.donor_name,
      detail: d.method, amount: d.amount, note: d.note,
    })),
    ...data.expenses.map((e) => ({
      kind: "expense" as const, id: e.id, date: e.date, label: e.title,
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

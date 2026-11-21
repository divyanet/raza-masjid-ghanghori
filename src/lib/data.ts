import type { MasjidData } from "./types";

// Seed data — EXACTLY the same as seed.sql in the repo root.
// Donations: 50000 + 35000 + 25000 + 15000 + 15000 + 10000 = 150000
// Expenses:  20000 + 8500 + 7000 + 6500 + 3000 = 45000
// Every entry is labelled Placeholder — edit/delete from Admin.
export const SEED_DATA: MasjidData = {
  settings: {
    masjid_name: "Raza Masjid Ghanghori",
    village: "Ghanghori",
    about:
      "Raza Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu'ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.",
    phone: "",
    address: "Village Ghanghori",
    fajr: "05:15",
    zohar: "13:00",
    asr: "16:30",
    maghrib: "17:45",
    isha: "19:30",
    jumuah: "13:00",
  },
  donations: [
    { id: 1, donor_name: "Placeholder — Jumu'ah Chanda", amount: 50000, date: "2026-11-07", method: "Cash", note: "Placeholder" },
    { id: 2, donor_name: "Placeholder — Gaon Chanda", amount: 35000, date: "2026-11-08", method: "Cash", note: "Placeholder" },
    { id: 3, donor_name: "Placeholder — Donor", amount: 25000, date: "2026-11-10", method: "UPI", note: "Placeholder" },
    { id: 4, donor_name: "Placeholder — Donor", amount: 15000, date: "2026-11-14", method: "Cash", note: "Placeholder" },
    { id: 5, donor_name: "Placeholder — Donor", amount: 15000, date: "2026-11-15", method: "Bank", note: "Placeholder" },
    { id: 6, donor_name: "Placeholder — Donor", amount: 10000, date: "2026-11-20", method: "Cash", note: "Placeholder" },
  ],
  expenses: [
    { id: 1, title: "Placeholder — Imam Sahab Tankhwah", category: "Imam Salary", amount: 20000, date: "2026-11-01", note: "Placeholder" },
    { id: 2, title: "Placeholder — Bijli Bill", category: "Bijli", amount: 8500, date: "2026-11-05", note: "Placeholder" },
    { id: 3, title: "Placeholder — Marammat / Repair", category: "Construction", amount: 7000, date: "2026-11-12", note: "Placeholder" },
    { id: 4, title: "Placeholder — Safai aur Maintenance", category: "Safai", amount: 6500, date: "2026-11-15", note: "Placeholder" },
    { id: 5, title: "Placeholder — Paani aur Misc", category: "Misc", amount: 3000, date: "2026-11-18", note: "Placeholder" },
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

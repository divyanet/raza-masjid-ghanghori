export interface Settings {
  masjid_name: string;
  village: string;
  about: string;
  phone: string;
  address: string;
  fajr: string;
  zohar: string;
  asr: string;
  maghrib: string;
  isha: string;
  jumuah: string;
}

export interface LedgerBook {
  id: number;
  title: string;
  slug: string; // URL naam: /ledger/<slug>
  description: string;
  created_at?: string;
  updated_at?: string;
}

export interface Donation {
  id: number;
  ledger_id: number;
  donor_name: string;
  amount: number;
  date: string;
  method: string;
  note: string;
}

export interface Expense {
  id: number;
  ledger_id: number;
  title: string;
  category: string;
  amount: number;
  date: string;
  note: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  date: string;
}

export interface MasjidData {
  settings: Settings;
  ledgers: LedgerBook[];
  donations: Donation[];
  expenses: Expense[];
  announcements: Announcement[];
}

export type Lang = "en" | "hi";

export const EXPENSE_CATEGORIES = [
  "Imam Salary",
  "Bijli",
  "Construction",
  "Safai",
  "Misc",
] as const;

export function inr(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

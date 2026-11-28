// Shared prayer-time helpers (IST — village time, Asia/Kolkata).
import type { Settings } from "./types";

// IST parts of a Date.
export function istParts(d: Date): Record<string, string> {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long",
    year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const parts: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) parts[p.type] = p.value;
  return parts;
}

// IST calendar day as a UTC-midnight date (so the daily hadith flips at midnight in the village).
export function istDate(d: Date): Date {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
  const [y, m, day] = fmt.format(d).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

// Hijri date (Umm al-Qura) for the same day, e.g. "18 Jumada al-Akhirah 1448".
// Returns null when the Islamic calendar is not supported by the browser.
export function hijriDate(d: Date): string | null {
  try {
    return new Intl.DateTimeFormat("en-GB-u-ca-islamic-umalqura", {
      timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric",
    }).format(d);
  } catch {
    return null;
  }
}

function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Next prayer from now (IST). On Friday, Zohar is replaced by Jumu'ah.
export function nextPrayer(s: Settings, now: Date): { key: string; secs: number } {
  const p = istParts(now);
  const nowMin = (Number(p.hour) % 24) * 60 + Number(p.minute);
  const isFriday = p.weekday === "Friday";
  const list = [
    { key: "fajr", min: toMin(s.fajr) },
    { key: isFriday ? "jumuah" : "zohar", min: toMin(isFriday ? s.jumuah : s.zohar) },
    { key: "asr", min: toMin(s.asr) },
    { key: "maghrib", min: toMin(s.maghrib) },
    { key: "isha", min: toMin(s.isha) },
  ];
  for (const item of list) {
    if (item.min > nowMin) {
      return { key: item.key, secs: (item.min - nowMin) * 60 - now.getSeconds() };
    }
  }
  // No prayer left today — tomorrow's Fajr.
  return { key: "fajr", secs: (24 * 60 - nowMin + toMin(s.fajr)) * 60 - now.getSeconds() };
}

export function countdown(secs: number): string {
  const s = Math.max(0, secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(r)}`;
}

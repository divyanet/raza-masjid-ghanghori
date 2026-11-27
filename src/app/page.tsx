"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { formatLongDate, latestEntryDate, totals } from "../lib/data";
import { inr } from "../lib/types";
import type { Settings } from "../lib/types";

const PRAYERS = [
  ["fajr", "fajr"],
  ["zohar", "zohar"],
  ["asr", "asr"],
  ["maghrib", "maghrib"],
  ["isha", "isha"],
  ["jumuah", "jumuah"],
] as const;

function formatTime(hhmm: string): string {
  if (!/^\d{1,2}:\d{2}$/.test(hhmm)) return hhmm;
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

// IST parts of a Date (village time — Asia/Kolkata).
function istParts(d: Date) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long",
    year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const parts: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) parts[p.type] = p.value;
  return parts;
}

function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Next prayer from now (IST). On Friday, Zohar is replaced by Jumu'ah.
function nextPrayer(s: Settings, now: Date): { key: string; secs: number } {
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

function countdown(secs: number): string {
  const s = Math.max(0, secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(r)}`;
}

export default function HomePage() {
  const { lang, data, isLive } = useStore();
  const s = data.settings;
  const tot = totals(data);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const parts = istParts(now);
  const isFriday = parts.weekday === "Friday";
  const next = nextPrayer(s, now);
  const dateLine = `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
  const latest = formatLongDate(latestEntryDate(data));
  const ledgerNote = t(lang, "ledgerNote")
    .replace("{date}", latest)
    .replace("{j}", String(data.donations.length))
    .replace("{k}", String(data.expenses.length));

  return (
    <>
      {isFriday && (
        <div className="friday-bar">
          <div className="friday-date">{dateLine}</div>
          <div><span className="jumuah-badge">{t(lang, "jumuahDay")}</span></div>
          <div className="friday-countdown">{countdown(next.secs)}</div>
          <div className="friday-next">
            {t(lang, "nextPrayer")}: {t(lang, next.key)} — in {Math.floor(next.secs / 3600)}h {Math.floor((next.secs % 3600) / 60)}m
          </div>
        </div>
      )}

      <section className="hero">
        <p className="bismillah" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <h1 className="hero-title">{s.masjid_name.replace(" Ghanghori", "")}</h1>
        <p className="hero-village">Village {s.village}</p>
        <img src="/hero-mosque.jpg" alt="Raza Masjid at night" className="hero-img" />
      </section>

      <div className={isLive ? "notice green" : "notice"}>{t(lang, isLive ? "liveMode" : "demoMode")}</div>

      <h2>{t(lang, "namazTimings")}</h2>
      <p className="muted">{t(lang, "timingsNote")}</p>
      <div className="timings">
        {PRAYERS.map(([key, labelKey]) => (
          <div className="timing" key={key}>
            <small>{t(lang, labelKey)}</small>
            <strong>{formatTime(s[key])}</strong>
          </div>
        ))}
      </div>

      <div className="grid-3" style={{ marginTop: 32 }}>
        <div className="stat green"><small>{t(lang, "totalChanda")}</small><strong>{inr(tot.totalDonations)}</strong><span className="stat-sub">{t(lang, "totalJama")}</span></div>
        <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong>{inr(tot.totalExpenses)}</strong></div>
        <div className="stat gold"><small>{t(lang, "balance")}</small><strong>{inr(tot.balance)}</strong></div>
      </div>

      <p className="muted" style={{ marginTop: 12 }}>{ledgerNote}</p>
      <p style={{ marginTop: 12 }}>
        <Link href="/hisaab">{t(lang, "viewHisaab")} →</Link>
      </p>

      {isFriday && (
        <>
          <h2>{t(lang, "announcements")}</h2>
          {data.announcements.length === 0 && <p className="muted">{t(lang, "noAnnouncements")}</p>}
          {data.announcements.map((a) => (
            <article className="announcement" key={a.id}>
              <h3>{a.title}</h3>
              <p>{a.body}</p>
              <small>{a.date}</small>
            </article>
          ))}
        </>
      )}
    </>
  );
}

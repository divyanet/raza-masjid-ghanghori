"use client";

import Link from "next/link";
import { t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { totals } from "../lib/data";
import { inr } from "../lib/types";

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

export default function HomePage() {
  const { lang, data, isLive } = useStore();
  const s = data.settings;
  const tot = totals(data);

  return (
    <>
      <section className="hero">
        <img src="/hero-mosque.jpg" alt="Raza Masjid at night" className="hero-img" />
        <div className="hero-crescent" aria-hidden="true">☾</div>
        <h1 className="hero-title">{s.masjid_name.replace(" Ghanghori", "")}</h1>
        <p className="hero-village">Village {s.village}</p>
        <p className="bismillah" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <p>{s.about}</p>
        {s.phone ? <p className="muted">{s.phone}</p> : null}
      </section>

      <div className={isLive ? "notice green" : "notice"}>{t(lang, isLive ? "liveMode" : "demoMode")}</div>

      <div className="grid-3">
        <div className="stat green"><small>{t(lang, "totalChanda")}</small><strong>{inr(tot.totalDonations)}</strong></div>
        <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong>{inr(tot.totalExpenses)}</strong></div>
        <div className="stat gold"><small>{t(lang, "balance")}</small><strong>{inr(tot.balance)}</strong></div>
      </div>

      <p style={{ marginTop: 12 }}>
        <Link href="/hisaab">{t(lang, "viewHisaab")} →</Link>
      </p>

      <h2>{t(lang, "namazTimings")}</h2>
      <p className="muted">{t(lang, "jamaatTime")}</p>
      <div className="timings">
        {PRAYERS.map(([key, labelKey]) => (
          <div className="timing" key={key}>
            <small>{t(lang, labelKey)}</small>
            <strong>{formatTime(s[key])}</strong>
          </div>
        ))}
      </div>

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
  );
}

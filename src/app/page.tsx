"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { formatLongDate, latestEntryDate, totals } from "../lib/data";
import { getDailyHadith } from "../lib/hadiths";
import { countdown, istDate, istParts, nextPrayer } from "../lib/prayer";
import { inr } from "../lib/types";
import type { Settings } from "../lib/types";
import { displayText } from "../lib/transliterate";
import StarMark from "../components/StarMark";
import LedgerCards from "../components/LedgerCards";
import LoadingHisaab from "../components/LoadingHisaab";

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
  const { lang, data, ready } = useStore();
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
  const hadith = getDailyHadith(istDate(now));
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

      <section className="hero-bg">
        <div className="hero-bg-inner">
          <p className="hero-eyebrow">Village {s.village}</p>
          <h1 className="hero-title">{s.masjid_name.replace(" Ghanghori", "")}</h1>
          <p className="hero-sub">{t(lang, "heroSub")}</p>
          <div className="hero-cta">
            <a href="#timings" className="btn-pill primary">{t(lang, "heroCtaTimings")}</a>
            <Link href="/hisaab" className="btn-pill outline">{t(lang, "heroCtaHisaab")}</Link>
          </div>
          <div className="hero-chip">
            <StarMark />
            {t(lang, "nextPrayer")}: {t(lang, next.key)} — {countdown(next.secs)}
          </div>
        </div>
      </section>

      <div className="calligraphy">
        <p dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      </div>

      <section className="home-section" id="timings">
        <p className="eyebrow">{t(lang, "timingsEyebrow")}</p>
        <h2>{t(lang, "namazTimings")}</h2>
        <div className="prayer-card">
          {PRAYERS.map(([key, labelKey]) => (
            <div className={key === next.key ? "prayer-row next" : "prayer-row"} key={key}>
              <span className="prayer-name">
                {t(lang, labelKey)}
                {key === next.key && <span className="prayer-next-badge">{t(lang, "nextBadge")}</span>}
              </span>
              <span className="prayer-time">{formatTime(s[key])}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section">
        <p className="eyebrow">{t(lang, "hisaabEyebrow")}</p>
        <div className="totals-band">
          <div className="totals-grid">
            <div className="totals-item totals-jama"><small>{t(lang, "totalJamaChanda")}</small><strong>{ready ? inr(tot.totalDonations) : "…"}</strong></div>
            <div className="totals-item totals-kharcha"><small>{t(lang, "totalKharcha")}</small><strong>{ready ? inr(tot.totalExpenses) : "…"}</strong></div>
            <div className="totals-item totals-balance"><small>{t(lang, "balanceShesh")}</small><strong>{ready ? inr(tot.balance) : "…"}</strong></div>
          </div>
          <div className="totals-link"><Link href="/hisaab">{t(lang, "viewHisaab")} →</Link></div>
        </div>
        {ready && <p className="note-strip" style={{ marginTop: 12 }}>{ledgerNote}</p>}
      </section>

      <section className="home-section">
        <p className="eyebrow">{t(lang, "ledgerEyebrow")}</p>
        <h2>{t(lang, "ledgerPages")}</h2>
        {ready ? <LedgerCards data={data} lang={lang} hrefBase="/ledger" /> : <LoadingHisaab />}
      </section>

      <section className="home-section">
        <p className="eyebrow">{t(lang, "hadithEyebrow")}</p>
        <h2>{t(lang, "dailyHadith")}</h2>
        <div className="hadith-card">
          <span className="hadith-mark" aria-hidden="true">❝</span>
          <p className="hadith-text">“{hadith.text}”</p>
          <p className="hadith-source">{t(lang, "source")}: {hadith.source}</p>
        </div>
      </section>

      {isFriday && (
        <section className="home-section">
          <h2>{t(lang, "announcements")}</h2>
          {ready && data.announcements.length === 0 && <p className="muted">{t(lang, "noAnnouncements")}</p>}
          {ready && data.announcements.map((a) => (
            <article className="announcement" key={a.id}>
              <h3>{displayText(a.title, lang)}</h3>
              <p>{displayText(a.body, lang)}</p>
              <small>{a.date}</small>
            </article>
          ))}
        </section>
      )}
    </>
  );
}

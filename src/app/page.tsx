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
import StarMark from "../components/StarMark";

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
  const { lang, data } = useStore();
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

      <section className="hero-center">
        <p className="hero-eyebrow">Village {s.village}</p>
        <h1 className="hero-title">{s.masjid_name}</h1>
        <p className="hero-sub">{t(lang, "heroSub")}</p>
        <div className="hero-cta">
          <a href="#timings" className="btn-pill primary">{t(lang, "heroCtaTimings")}</a>
          <Link href="/hisaab" className="btn-pill outline">{t(lang, "heroCtaHisaab")}</Link>
        </div>
        <div className="trust-badges">
          <span>{t(lang, "trustFree")}</span>
          <span>{t(lang, "trustNoSignup")}</span>
          <span>{t(lang, "trustOpen")}</span>
        </div>
        <div className="hero-art">
          <img src="/hero-mosque.jpg" alt="Noori Masjid Ghanghori — raat me safed masjid, hara gumbad, lambi minaar, chaand aur gaon ke khet" className="hero-art-img" />
        </div>
        <div className="hero-chip">
          <StarMark />
          {t(lang, "nextPrayer")}: {t(lang, next.key)} — {countdown(next.secs)}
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
        <div className="grid-3">
          <div className="stat"><small>{t(lang, "totalJamaChanda")}</small><strong className="jama-amt">{inr(tot.totalDonations)}</strong></div>
          <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong className="kharcha-amt">{inr(tot.totalExpenses)}</strong></div>
          <div className="stat"><small>{t(lang, "balanceShesh")}</small><strong>{inr(tot.balance)}</strong></div>
        </div>
        <p style={{ marginTop: 16 }}><Link href="/hisaab">{t(lang, "viewHisaab")} →</Link></p>
        <p className="note-strip" style={{ marginTop: 12 }}>{ledgerNote}</p>
      </section>

      <section className="home-section">
        <h2>{t(lang, "whatIsTitle")}</h2>
        <p className="section-sub">{t(lang, "whatIsText")}</p>
      </section>

      <section className="home-section">
        <h2>{t(lang, "whyTitle")}</h2>
        <div className="feature-grid">
          <div className="feature-card"><h3>{t(lang, "why1Title")}</h3><p>{t(lang, "why1Text")}</p></div>
          <div className="feature-card"><h3>{t(lang, "why2Title")}</h3><p>{t(lang, "why2Text")}</p></div>
          <div className="feature-card"><h3>{t(lang, "why3Title")}</h3><p>{t(lang, "why3Text")}</p></div>
          <div className="feature-card"><h3>{t(lang, "why4Title")}</h3><p>{t(lang, "why4Text")}</p></div>
          <div className="feature-card"><h3>{t(lang, "why5Title")}</h3><p>{t(lang, "why5Text")}</p></div>
          <div className="feature-card"><h3>{t(lang, "why6Title")}</h3><p>{t(lang, "why6Text")}</p></div>
        </div>
      </section>

      <section className="home-section">
        <h2>{t(lang, "howTitle")}</h2>
        <p className="section-sub">{t(lang, "howSub")}</p>
        <div className="steps-grid">
          <div className="step-card"><span className="step-num">1</span><h3>{t(lang, "how1Title")}</h3><p>{t(lang, "how1Text")}</p></div>
          <div className="step-card"><span className="step-num">2</span><h3>{t(lang, "how2Title")}</h3><p>{t(lang, "how2Text")}</p></div>
          <div className="step-card"><span className="step-num">3</span><h3>{t(lang, "how3Title")}</h3><p>{t(lang, "how3Text")}</p></div>
        </div>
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

      <section className="home-section">
        <h2>{t(lang, "faqTitle")}</h2>
        <div className="faq-item"><h3>{t(lang, "faq1Q")}</h3><p>{t(lang, "faq1A")}</p></div>
        <div className="faq-item"><h3>{t(lang, "faq2Q")}</h3><p>{t(lang, "faq2A")}</p></div>
        <div className="faq-item"><h3>{t(lang, "faq3Q")}</h3><p>{t(lang, "faq3A")}</p></div>
        <div className="faq-item"><h3>{t(lang, "faq4Q")}</h3><p>{t(lang, "faq4A")}</p></div>
      </section>

      <section className="home-section">
        <div className="cta-band">
          <h2>{t(lang, "ctaTitle")}</h2>
          <p>{t(lang, "ctaText")}</p>
          <Link href="/hisaab" className="btn-pill primary">{t(lang, "heroCtaHisaab")}</Link>
        </div>
      </section>

      {isFriday && (
        <section className="home-section">
          <h2>{t(lang, "announcements")}</h2>
          {data.announcements.length === 0 && <p className="muted">{t(lang, "noAnnouncements")}</p>}
          {data.announcements.map((a) => (
            <article className="announcement" key={a.id}>
              <h3>{a.title}</h3>
              <p>{a.body}</p>
              <small>{a.date}</small>
            </article>
          ))}
        </section>
      )}
    </>
  );
}

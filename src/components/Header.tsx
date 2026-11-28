"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGS, t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { countdown, hijriDate, istParts, nextPrayer } from "../lib/prayer";
import StarMark from "./StarMark";

export default function Header() {
  const { lang, setLang, data } = useStore();
  const pathname = usePathname();
  const active = (p: string) => (pathname === p ? "nav-link active" : "nav-link");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const parts = istParts(now);
  const dateLine = `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
  const hijri = hijriDate(now);
  const next = nextPrayer(data.settings, now);

  return (
    <header className="header">
      <div className="topbar">
        <div className="container topbar-inner">
          <span>{dateLine}{hijri ? ` • ${hijri}` : ""}</span>
          <span className="topbar-next">
            {t(lang, "nextPrayer")}: {t(lang, next.key)} — {countdown(next.secs)}
          </span>
        </div>
      </div>
      <div className="container header-inner">
        <Link href="/" className="brand">
          <StarMark className="brand-star" />
          <span className="brand-text">
            <strong>Noori Masjid</strong>
            <small>Village Ghanghori</small>
          </span>
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/" className={active("/")}>{t(lang, "home")}</Link>
          <Link href="/hisaab" className={active("/hisaab")}>{t(lang, "hisaab")}</Link>
          <Link href="/ledger" className={active("/ledger")}>{t(lang, "ledgerNav")}</Link>
          <Link href="/admin" className={active("/admin")}>{t(lang, "admin")}</Link>
        </nav>
        <div className="lang-switch" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              className={lang === l.code ? "lang-btn active" : "lang-btn"}
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

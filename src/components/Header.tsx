"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGS, t } from "../lib/i18n";
import { useStore } from "../lib/store";

export default function Header() {
  const { lang, setLang, data } = useStore();
  const pathname = usePathname();
  const active = (p: string) => (pathname === p ? "nav-link active" : "nav-link");

  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">M</span>
          <span className="brand-text">
            <strong>{data.settings.masjid_name}</strong>
            <small>{data.settings.village}</small>
          </span>
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/" className={active("/")}>{t(lang, "home")}</Link>
          <Link href="/hisaab" className={active("/hisaab")}>{t(lang, "hisaab")}</Link>
          <Link href="/ledger" className={active("/ledger")}>{t(lang, "ledger")}</Link>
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

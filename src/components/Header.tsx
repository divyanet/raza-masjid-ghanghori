"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGS, t } from "../lib/i18n";
import { useStore } from "../lib/store";

export default function Header() {
  const { lang, setLang } = useStore();
  const pathname = usePathname();
  const active = (p: string) => (pathname === p ? "nav-link active" : "nav-link");

  return (
    <header className="header">
      <div className="container header-inner">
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

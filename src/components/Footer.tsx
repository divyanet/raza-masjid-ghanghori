"use client";

import Link from "next/link";
import { t } from "../lib/i18n";
import { useStore } from "../lib/store";
import StarMark from "./StarMark";

export default function Footer() {
  const { lang } = useStore();
  return (
    <footer className="footer-dark">
      <div className="container footer-inner">
        <StarMark className="footer-star" />
        <p className="footer-bismillah" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <p className="footer-name">Noori Masjid • Village Ghanghori</p>
        <p className="footer-note">{t(lang, "footerNote")}</p>
        <nav className="footer-nav" aria-label="Footer">
          <Link href="/">{t(lang, "home")}</Link>
          <Link href="/hisaab">{t(lang, "hisaab")}</Link>
          <Link href="/ledger">{t(lang, "ledgerNav")}</Link>
          <Link href="/admin">{t(lang, "admin")}</Link>
        </nav>
      </div>
    </footer>
  );
}

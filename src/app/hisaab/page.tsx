"use client";

import Link from "next/link";
import { formatLongDate, latestEntryDate, recentMonthTotals, totals } from "../../lib/data";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";

export default function HisaabPage() {
  const { lang, data } = useStore();
  const tot = totals(data);
  const months = recentMonthTotals(data.donations, data.expenses, 4);
  const latest = formatLongDate(latestEntryDate(data));
  const n = data.donations.length + data.expenses.length;
  const summary = t(lang, "entriesTill")
    .replace("{n}", String(n))
    .replace("{date}", latest);

  return (
    <>
      <h1>{t(lang, "hisaab")}</h1>
      <p className="muted">{t(lang, "hisaabTagline")}</p>
      <p className="muted">{summary}</p>

      <div className="grid-3">
        <div className="stat green">
          <small>{t(lang, "totalJama")}</small><strong>{inr(tot.totalDonations)}</strong>
          <span className="stat-sub">{t(lang, "entriesWord").replace("{n}", String(data.donations.length))}</span>
        </div>
        <div className="stat">
          <small>{t(lang, "totalKharcha")}</small><strong>{inr(tot.totalExpenses)}</strong>
          <span className="stat-sub">{t(lang, "entriesWord").replace("{n}", String(data.expenses.length))}</span>
        </div>
        <div className="stat gold">
          <small>{t(lang, "balance")}</small><strong>{inr(tot.balance)}</strong>
          <span className="stat-sub">{t(lang, "tillDate").replace("{date}", latest)}</span>
        </div>
      </div>

      <p style={{ marginTop: 12 }}>
        <Link href="/ledger">{t(lang, "viewLedger")} →</Link>
      </p>

      <h2>{t(lang, "monthWise")}</h2>
      <p className="muted">{t(lang, "monthSub")}</p>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>{t(lang, "month")}</th><th className="num">{t(lang, "jama")}</th><th className="num">{t(lang, "kharcha")}</th></tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key}><td>{m.label}</td><td className="num">{inr(m.donations)}</td><td className="num">{inr(m.expenses)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t(lang, "categoryBreakdown")}</h2>
      <p className="muted">{t(lang, "categorySub")}</p>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>{t(lang, "category")}</th><th className="num">{t(lang, "amount")}</th></tr>
          </thead>
          <tbody>
            <tr><td>{t(lang, "jama")}</td><td className="num">{inr(tot.totalDonations)}</td></tr>
            <tr><td>{t(lang, "kharcha")}</td><td className="num">{inr(tot.totalExpenses)}</td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

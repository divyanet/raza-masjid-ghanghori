"use client";

import Link from "next/link";
import { categoryBreakdown, monthTotals, totals } from "../../lib/data";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";

export default function HisaabPage() {
  const { lang, data } = useStore();
  const tot = totals(data);
  const cats = categoryBreakdown(data.expenses);
  const months = monthTotals(data.donations, data.expenses);
  const maxCat = cats.length ? cats[0][1] : 1;

  return (
    <>
      <h1>{t(lang, "hisaab")}</h1>
      <p className="muted">{t(lang, "placeholderNote")}</p>

      <div className="grid-3">
        <div className="stat green"><small>{t(lang, "totalChanda")}</small><strong>{inr(tot.totalDonations)}</strong></div>
        <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong>{inr(tot.totalExpenses)}</strong></div>
        <div className="stat gold"><small>{t(lang, "balance")}</small><strong>{inr(tot.balance)}</strong></div>
      </div>

      <p style={{ marginTop: 12 }}>
        <Link href="/ledger">{t(lang, "viewLedger")} →</Link>
      </p>

      <h2>{t(lang, "categoryBreakdown")}</h2>
      <div className="card">
        {cats.length === 0 && <p className="muted">—</p>}
        {cats.map(([cat, amt]) => (
          <div className="bar-row" key={cat}>
            <span className="bar-label">{cat}</span>
            <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(4, (amt / maxCat) * 100)}%` }} /></span>
            <span className="bar-value">{inr(amt)}</span>
          </div>
        ))}
      </div>

      <h2>{t(lang, "monthWise")}</h2>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>{t(lang, "month")}</th><th className="num">{t(lang, "received")}</th><th className="num">{t(lang, "spent")}</th></tr>
          </thead>
          <tbody>
            {months.map(([m, v]) => (
              <tr key={m}><td>{m}</td><td className="num">{inr(v.donations)}</td><td className="num">{inr(v.expenses)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t(lang, "chandaList")}</h2>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>{t(lang, "donor")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th>{t(lang, "method")}</th><th>{t(lang, "note")}</th></tr>
          </thead>
          <tbody>
            {data.donations.map((d) => (
              <tr key={d.id}><td>{d.donor_name}</td><td className="num">{inr(d.amount)}</td><td>{d.date}</td><td>{d.method}</td><td>{d.note}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t(lang, "kharchaList")}</h2>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>{t(lang, "title")}</th><th>{t(lang, "category")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th>{t(lang, "note")}</th></tr>
          </thead>
          <tbody>
            {data.expenses.map((e) => (
              <tr key={e.id}><td>{e.title}</td><td>{e.category}</td><td className="num">{inr(e.amount)}</td><td>{e.date}</td><td>{e.note}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

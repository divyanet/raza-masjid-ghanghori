"use client";

import { categoryGroups, formatMonthKey, monthTotals, totals } from "../../lib/data";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";
import { displayText } from "../../lib/transliterate";

export default function HisaabPage() {
  const { lang, data } = useStore();
  const tot = totals(data);
  // Months that have data, oldest first, plus a Total row (public copy).
  const months = [...monthTotals(data.donations, data.expenses)].reverse();
  const groups = categoryGroups(data);

  return (
    <>
      <p className="eyebrow">{t(lang, "hisaabEyebrow")}</p>
      <h1>{t(lang, "hisaabTitle")}</h1>
      <p className="muted">{t(lang, "hisaabTagline")}</p>

      <div className="grid-3">
        <div className="stat"><small>{t(lang, "totalJamaChanda")}</small><strong className="jama-amt">{inr(tot.totalDonations)}</strong></div>
        <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong className="kharcha-amt">{inr(tot.totalExpenses)}</strong></div>
        <div className="stat dark"><small>{t(lang, "balanceShesh")}</small><strong>{inr(tot.balance)}</strong></div>
      </div>

      <h2>{t(lang, "monthWise")}</h2>
      <div className="card table-wrap">
        <table className="hisaab-table">
          <thead>
            <tr><th>{t(lang, "month")}</th><th className="num">{t(lang, "jamaCol")}</th><th className="num">{t(lang, "kharchaCol")}</th></tr>
          </thead>
          <tbody>
            {months.map(([m, v]) => (
              <tr key={m}>
                <td>{formatMonthKey(m)}</td>
                <td className={v.donations ? "num amt-jama" : "num dash"}>{v.donations ? inr(v.donations) : "—"}</td>
                <td className={v.expenses ? "num amt-kharcha" : "num dash"}>{v.expenses ? inr(v.expenses) : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td><strong>{t(lang, "total")}</strong></td>
              <td className="num amt-jama"><strong>{inr(tot.totalDonations)}</strong></td>
              <td className="num amt-kharcha"><strong>{inr(tot.totalExpenses)}</strong></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <h2>{t(lang, "categoryBreakdown")}</h2>
      <div className="card table-wrap">
        <table className="hisaab-table">
          <thead>
            <tr><th>{t(lang, "category")}</th><th className="num">{t(lang, "amount")} (₹)</th></tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.label}><td>{displayText(g.label, lang)}</td><td className={g.kind === "donation" ? "num amt-jama" : "num amt-kharcha"}>{inr(g.amount)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {groups.filter((g) => g.kind === "donation" && g.amounts.length > 1).map((g) => (
        <p className="note-strip" key={g.label}>
          {displayText(g.label, lang)} {t(lang, "jama")}: {g.amounts.map((a) => inr(a)).join(" + ")} = {inr(g.amount)}
        </p>
      ))}
    </>
  );
}

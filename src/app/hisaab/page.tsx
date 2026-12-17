"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { categoryGroups, formatMonthKey, ledgerData, monthTotals, totals } from "../../lib/data";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";
import { displayText } from "../../lib/transliterate";
import LedgerCards from "../../components/LedgerCards";
import LoadingHisaab from "../../components/LoadingHisaab";

export default function HisaabPage() {
  const { lang, data, ready } = useStore();
  // Har ledger ka hisaab alag: /hisaab?id=2
  const [selectedLedgerId, setSelectedLedgerId] = useState(1);
  useEffect(() => {
    const id = parseInt(new URLSearchParams(window.location.search).get("id") || "1", 10);
    if (id > 0) setSelectedLedgerId(id);
  }, []);
  const ledgers = useMemo(() => [...(data.ledgers || [])].sort((a, b) => a.id - b.id), [data.ledgers]);
  const currentLedger = ledgers.find((l) => l.id === selectedLedgerId) || ledgers[0] || { id: 1, title: "Main Ledger", description: "" };
  const scoped = useMemo(() => ledgerData(data, currentLedger.id), [data, currentLedger.id]);

  const tot = totals(scoped);
  const allTot = totals(data);
  // Months that have data, oldest first, plus a Total row (public copy).
  const months = [...monthTotals(scoped.donations, scoped.expenses)].reverse();
  const groups = categoryGroups(scoped);

  function selectLedger(id: number) {
    setSelectedLedgerId(id);
    try { window.history.replaceState(null, "", `/hisaab?id=${id}`); } catch { /* ignore */ }
  }

  return (
    <>
      <p className="eyebrow">{t(lang, "hisaabEyebrow")}</p>
      <h1>{t(lang, "hisaabTitle")}</h1>
      <p className="muted">{t(lang, "hisaabTagline")}{ready ? <> • {t(lang, "allLedgersTotal")}: {inr(allTot.balance)}</> : null}</p>

      {!ready ? <LoadingHisaab /> : (<>
      <LedgerCards data={data} lang={lang} selectedId={currentLedger.id} onSelect={selectLedger} />

      <h2>{displayText(currentLedger.title, lang)}</h2>
      {currentLedger.description ? <p className="muted">{displayText(currentLedger.description, lang)}</p> : null}
      <p><Link href={`/ledger?id=${currentLedger.id}`}>{t(lang, "openLedger")} →</Link></p>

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
            {months.length === 0 && (
              <tr><td colSpan={3} className="muted">{t(lang, "noEntries")}</td></tr>
            )}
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
            {groups.length === 0 && (
              <tr><td colSpan={2} className="muted">{t(lang, "noEntries")}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {groups.filter((g) => g.kind === "donation" && g.amounts.length > 1).map((g) => (
        <p className="note-strip" key={g.label}>
          {displayText(g.label, lang)} {t(lang, "jama")}: {g.amounts.map((a) => inr(a)).join(" + ")} = {inr(g.amount)}
        </p>
      ))}
    </>)}
    </>
  );
}

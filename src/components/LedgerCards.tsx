"use client";

import Link from "next/link";
import { ledgerTotals } from "../lib/data";
import { t } from "../lib/i18n";
import { displayText } from "../lib/transliterate";
import { inr, type Lang, type MasjidData } from "../lib/types";

// Ledger pages list — WordPress pages/posts jaisi list. Har card ek alag
// ledger page hai: naam, description, chanda/kharcha/balance ke saath.
export default function LedgerCards({
  data, lang, selectedId, onSelect, hrefBase,
}: {
  data: MasjidData;
  lang: Lang;
  selectedId?: number;
  onSelect?: (id: number) => void;
  hrefBase?: string;
}) {
  const ledgers = [...(data.ledgers || [])].sort((a, b) => a.id - b.id);
  if (ledgers.length === 0) return null;
  return (
    <div className="ledger-grid no-print">
      {ledgers.map((l) => {
        const tot = ledgerTotals(data, l.id);
        const count =
          data.donations.filter((d) => (d.ledger_id || 1) === l.id).length +
          data.expenses.filter((e) => (e.ledger_id || 1) === l.id).length;
        const inner = (
          <>
            <span className="ledger-page-title">{displayText(l.title, lang)}</span>
            {l.description ? <span className="ledger-page-desc">{displayText(l.description, lang)}</span> : null}
            <span className="ledger-page-nums">
              <span className="amt-jama">+{inr(tot.totalDonations)}</span>
              <span className="amt-kharcha">−{inr(tot.totalExpenses)}</span>
              <span className="ledger-page-balance">{t(lang, "balance")}: <strong>{inr(tot.balance)}</strong></span>
            </span>
            <span className="ledger-page-meta">{count} {t(lang, "entriesWord2")} • {t(lang, "openLedger")} →</span>
          </>
        );
        const cls = "ledger-page-card" + (l.id === selectedId ? " selected" : "");
        return onSelect ? (
          <button key={l.id} type="button" className={cls} onClick={() => onSelect(l.id)} aria-pressed={l.id === selectedId}>
            {inner}
          </button>
        ) : (
          <Link key={l.id} href={`${hrefBase || "/ledger"}?id=${l.id}`} className={cls}>
            {inner}
          </Link>
        );
      })}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  addDonation, addExpense, deleteDonation, deleteExpense, isLoggedIn,
  updateDonation, updateExpense,
} from "../../lib/api";
import { buildLedger, formatShortDate, type LedgerEntry } from "../../lib/data";
import { t } from "../../lib/i18n";
import { exportLedgerImage, exportLedgerPdf, type LedgerExportData } from "../../lib/ledger-export";
import { useStore } from "../../lib/store";
import { EXPENSE_CATEGORIES, inr } from "../../lib/types";

const today = () => new Date().toISOString().slice(0, 10);

type Kind = "donation" | "expense";

interface EntryForm {
  kind: Kind;
  label: string;
  amount: string;
  date: string;
  detail: string;
  note: string;
}

const blankForm = (kind: Kind): EntryForm => ({
  kind, label: "", amount: "", date: today(), detail: kind === "donation" ? "Cash" : "Misc", note: "",
});

function csvCell(v: string | number): string {
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

export default function LedgerPage() {
  const { lang, data, refresh } = useStore();
  const [authed, setAuthed] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | Kind>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<EntryForm>(blankForm("donation"));
  const [editing, setEditing] = useState<{ kind: Kind; id: number } | null>(null);
  const [editForm, setEditForm] = useState<EntryForm>(blankForm("donation"));
  const [exported, setExported] = useState<{ kind: "image" | "pdf"; url: string; filename: string; blob: Blob; canShare: boolean } | null>(null);

  useEffect(() => { setAuthed(isLoggedIn()); }, []);

  // A freshly generated file belongs to the current filter — clear it when the filter changes.
  useEffect(() => {
    if (exported) { URL.revokeObjectURL(exported.url); setExported(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate, typeFilter, query]);

  const entries = useMemo(() => buildLedger(data), [data]);

  // Traditional ledger order: oldest first, so the running balance grows downward.
  const chronological = useMemo(() => [...entries].reverse(), [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chronological.filter((e) => {
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      if (typeFilter !== "all" && e.kind !== typeFilter) return false;
      if (q && !(e.label + " " + e.detail + " " + e.note).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chronological, fromDate, toDate, typeFilter, query]);

  // Opening balance = balance just before the first shown entry (0 when showing all).
  const openingBalance = useMemo(() => {
    if (filtered.length === 0) return 0;
    const first = filtered[0];
    const idx = chronological.findIndex((e) => e.kind === first.kind && e.id === first.id);
    return idx > 0 ? chronological[idx - 1].balanceAfter : 0;
  }, [chronological, filtered]);
  const closingBalance = filtered.length ? filtered[filtered.length - 1].balanceAfter : openingBalance;

  const fJama = filtered.filter((e) => e.kind === "donation").reduce((s, e) => s + e.amount, 0);
  const fKharcha = filtered.filter((e) => e.kind === "expense").reduce((s, e) => s + e.amount, 0);

  function fail(e: unknown) {
    setError(e instanceof Error ? e.message : "Error");
    setOk("");
  }

  function exportData(): LedgerExportData {
    const period = fromDate || toDate
      ? `${fromDate || "…"} — ${toDate || "…"}`
      : filtered.length ? `${filtered[0].date} — ${filtered[filtered.length - 1].date}` : "—";
    return {
      entries: filtered,
      openingBalance,
      totalJama: fJama,
      totalKharcha: fKharcha,
      closingBalance,
      masjidName: data.settings.masjid_name,
      village: data.settings.village,
      period,
      labels: {
        ledger: t(lang, "ledger"), jama: t(lang, "jama"), kharcha: t(lang, "kharcha"),
        openingBalance: t(lang, "openingBalance"), closingBalance: t(lang, "closingBalance"),
        total: t(lang, "total"), srNo: t(lang, "srNo"), date: t(lang, "date"),
        entryType: t(lang, "entryType"), donor: t(lang, "donor"), method: t(lang, "method"),
        runningBalance: t(lang, "runningBalance"),
      },
    };
  }

  function canShareFile(file: File): boolean {
    try {
      return typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
    } catch { return false; }
  }

  async function saveImage() {
    setError(""); setBusy(true);
    try {
      const blob = await exportLedgerImage(exportData());
      const file = new File([blob], "masjid-ledger.png", { type: "image/png" });
      setExported({ kind: "image", url: URL.createObjectURL(blob), filename: "masjid-ledger.png", blob, canShare: canShareFile(file) });
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function savePdf() {
    setError(""); setBusy(true);
    try {
      const blob = await exportLedgerPdf(exportData());
      const file = new File([blob], "masjid-ledger.pdf", { type: "application/pdf" });
      setExported({ kind: "pdf", url: URL.createObjectURL(blob), filename: "masjid-ledger.pdf", blob, canShare: canShareFile(file) });
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function shareExported() {
    if (!exported) return;
    try {
      const file = new File([exported.blob], exported.filename, { type: exported.blob.type });
      await navigator.share({ files: [file] });
    } catch { /* user cancelled — ignore */ }
  }

  function closeExported() {
    if (exported) URL.revokeObjectURL(exported.url);
    setExported(null);
  }

  async function submitAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setOk("");
    const amount = parseInt(form.amount, 10);
    if (!form.label.trim() || !amount || amount <= 0) { setError(t(lang, "amount") + " / " + t(lang, "title")); return; }
    setBusy(true);
    try {
      if (form.kind === "donation") {
        await addDonation({ donor_name: form.label.trim(), amount, date: form.date, method: form.detail, note: form.note });
      } else {
        await addExpense({ title: form.label.trim(), category: form.detail, amount, date: form.date, note: form.note });
      }
      setForm(blankForm(form.kind));
      setOk(t(lang, "entrySaved"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  function startEdit(entry: LedgerEntry) {
    setEditing({ kind: entry.kind, id: entry.id });
    setEditForm({ kind: entry.kind, label: entry.label, amount: String(entry.amount), date: entry.date, detail: entry.detail, note: entry.note });
    setError(""); setOk("");
  }

  async function submitEdit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!editing) return;
    setError(""); setOk("");
    const amount = parseInt(editForm.amount, 10);
    if (!editForm.label.trim() || !amount || amount <= 0) { setError(t(lang, "amount") + " / " + t(lang, "title")); return; }
    setBusy(true);
    try {
      if (editing.kind === "donation") {
        await updateDonation(editing.id, { donor_name: editForm.label.trim(), amount, date: editForm.date, method: editForm.detail, note: editForm.note });
      } else {
        await updateExpense(editing.id, { title: editForm.label.trim(), category: editForm.detail, amount, date: editForm.date, note: editForm.note });
      }
      setEditing(null);
      setOk(t(lang, "entrySaved"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function del(kind: Kind, id: number) {
    if (!window.confirm("Delete? / Hatayein?")) return;
    setBusy(true);
    try {
      if (kind === "donation") await deleteDonation(id); else await deleteExpense(id);
      if (editing?.id === id) setEditing(null);
      setOk(t(lang, "entryDeleted"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  function downloadCSV() {
    const header = ["Date", "Type", "Name / Title", "Method / Category", "Jama", "Kharcha", "Balance", "Note"];
    const lines = filtered.map((e) => [
      e.date, e.kind === "donation" ? "Jama" : "Kharcha", e.label, e.detail,
      e.kind === "donation" ? e.amount : "", e.kind === "expense" ? e.amount : "",
      e.balanceAfter, e.note,
    ].map(csvCell).join(","));
    const blob = new Blob([[header.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "masjid-ledger.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setFromDate(""); setToDate(""); setQuery(""); setTypeFilter("all");
  }

  return (
    <>
      <h1>{t(lang, "ledger")}</h1>
      <p className="muted">{t(lang, "ledgerTagline")}</p>

      <div className="grid-4">
        <div className="stat"><small>{t(lang, "openingBalance")}</small><strong>{inr(openingBalance)}</strong></div>
        <div className="stat green"><small>{t(lang, "totalJama")}</small><strong>{inr(fJama)}</strong></div>
        <div className="stat"><small>{t(lang, "totalKharcha")}</small><strong>{inr(fKharcha)}</strong></div>
        <div className="stat gold"><small>{t(lang, "closingBalance")}</small><strong>{inr(closingBalance)}</strong></div>
      </div>

      {error && <p className="error">{error}</p>}
      {ok && <p className="success">{ok}</p>}

      {!authed && (
        <p className="notice">
          {t(lang, "loginToEdit")} <Link href="/admin">{t(lang, "adminLogin")} →</Link>
        </p>
      )}

      {authed && (
        <div className="card">
          <h3>{t(lang, "addEntry")}</h3>
          <form onSubmit={submitAdd}>
            <div className="form-row">
              <div>
                <label>{t(lang, "entryType")}</label>
                <select
                  value={form.kind}
                  onChange={(e) => {
                    const kind = e.target.value as Kind;
                    setForm({ ...blankForm(kind), label: form.label, amount: form.amount, date: form.date, note: form.note });
                  }}
                >
                  <option value="donation">{t(lang, "jama")}</option>
                  <option value="expense">{t(lang, "kharcha")}</option>
                </select>
              </div>
              <div>
                <label>{form.kind === "donation" ? t(lang, "donorName") : t(lang, "title")}</label>
                <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
              </div>
              <div>
                <label>{t(lang, "amount")} (₹)</label>
                <input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </div>
              <div>
                <label>{t(lang, "date")}</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </div>
              <div>
                <label>{form.kind === "donation" ? t(lang, "method") : t(lang, "category")}</label>
                {form.kind === "donation" ? (
                  <select value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })}>
                    <option>Cash</option><option>UPI</option><option>Bank</option>
                  </select>
                ) : (
                  <select value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label>{t(lang, "note")}</label>
                <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
              </div>
            </div>
            <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
          </form>
        </div>
      )}

      <div className="card">
        <div className="form-row" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
          <div>
            <label>{t(lang, "from")}</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div>
            <label>{t(lang, "to")}</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div>
            <label>{t(lang, "searchLedger")}</label>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, "searchLedger")} />
          </div>
        </div>
        <p style={{ marginTop: 12 }}>
          <button className="btn secondary small" type="button" onClick={clearFilters}>{t(lang, "clear")}</button>
          <span className="tabs" style={{ display: "inline-flex", margin: "0 0 0 8px" }}>
            {(["all", "donation", "expense"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`tab-btn${typeFilter === k ? " active" : ""}`}
                onClick={() => setTypeFilter(k)}
              >
                {k === "all" ? t(lang, "all") : k === "donation" ? t(lang, "jama") : t(lang, "kharcha")}
              </button>
            ))}
          </span>
        </p>
        <p className="muted">
          {t(lang, "entriesWord").replace("{n}", String(filtered.length))}
        </p>
        <p>
          <button className="btn secondary small" type="button" onClick={downloadCSV}>{t(lang, "downloadCSV")}</button>
          <button className="btn secondary small" type="button" onClick={saveImage} disabled={busy}>{t(lang, "saveImage")}</button>
          <button className="btn secondary small" type="button" onClick={savePdf} disabled={busy}>{t(lang, "downloadPDF")}</button>
          <button className="btn secondary small" type="button" onClick={() => window.print()}>{t(lang, "printLedger")}</button>
        </p>
      </div>

      {exported && (
        <div className="card">
          <h3>{exported.kind === "image" ? t(lang, "imageReady") : t(lang, "pdfReady")}</h3>
          {exported.kind === "image" && (
            <img src={exported.url} alt="Ledger" style={{ maxWidth: "100%", border: "1px solid var(--line)", borderRadius: 8 }} />
          )}
          <p>
            <a className="btn" href={exported.url} download={exported.filename}>{t(lang, "download")}</a>
            {exported.canShare && <button className="btn secondary" type="button" onClick={shareExported}>{t(lang, "share")}</button>}
            <button className="btn secondary" type="button" onClick={closeExported}>{t(lang, "cancel")}</button>
          </p>
          {exported.kind === "image" && <p className="muted">{t(lang, "longPressHint")}</p>}
        </div>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t(lang, "srNo")}</th><th>{t(lang, "date")}</th><th>{t(lang, "entryType")}</th><th>{t(lang, "donor")}</th>
              <th>{t(lang, "method")}</th><th className="num">{t(lang, "jama")}</th>
              <th className="num">{t(lang, "kharcha")}</th><th className="num">{t(lang, "runningBalance")}</th>
              {authed && <th></th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={authed ? 9 : 8} className="muted">{t(lang, "noEntries")}</td></tr>
            )}
            {filtered.length > 0 && (
              <tr>
                <td>—</td><td>—</td><td>—</td>
                <td colSpan={2}><strong>{t(lang, "openingBalance")}</strong></td>
                <td className="num">—</td><td className="num">—</td>
                <td className="num"><strong>{inr(openingBalance)}</strong></td>
                {authed && <td></td>}
              </tr>
            )}
            {filtered.map((e, i) => {
              const isEditing = editing?.kind === e.kind && editing?.id === e.id;
              if (isEditing) {
                return (
                  <tr key={`${e.kind}-${e.id}`}>
                    <td>—</td>
                    <td><input type="date" value={editForm.date} onChange={(ev) => setEditForm({ ...editForm, date: ev.target.value })} required /></td>
                    <td>{e.kind === "donation" ? t(lang, "jama") : t(lang, "kharcha")}</td>
                    <td><input value={editForm.label} onChange={(ev) => setEditForm({ ...editForm, label: ev.target.value })} required /></td>
                    <td>
                      {editForm.kind === "donation" ? (
                        <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })}>
                          <option>Cash</option><option>UPI</option><option>Bank</option>
                        </select>
                      ) : (
                        <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })}>
                          {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="num" colSpan={e.kind === "donation" ? 1 : 2}>
                      <input type="number" min={1} value={editForm.amount} onChange={(ev) => setEditForm({ ...editForm, amount: ev.target.value })} required />
                    </td>
                    {e.kind === "donation" && <td className="num">—</td>}
                    <td className="num">{inr(e.balanceAfter)}</td>
                    <td className="row-actions">
                      <button className="btn small" type="button" onClick={() => submitEdit()} disabled={busy}>{t(lang, "save")}</button>
                      <button className="btn secondary small" type="button" onClick={() => setEditing(null)}>{t(lang, "cancel")}</button>
                    </td>
                  </tr>
                );
              }
              return (
                <tr key={`${e.kind}-${e.id}`} className={e.kind === "donation" ? "row-jama" : "row-kharcha"}>
                  <td>{i + 1}</td>
                  <td>{formatShortDate(e.date)}</td>
                  <td><span className={e.kind === "donation" ? "badge badge-jama" : "badge badge-kharcha"}>{e.kind === "donation" ? t(lang, "jama") : t(lang, "kharcha")}</span></td>
                  <td>{e.label}{e.note ? <><br /><small>{e.note}</small></> : null}</td>
                  <td>{e.detail}</td>
                  <td className="num amt-jama">{e.kind === "donation" ? `+ ${inr(e.amount)}` : "—"}</td>
                  <td className="num amt-kharcha">{e.kind === "expense" ? `− ${inr(e.amount)}` : "—"}</td>
                  <td className="num"><strong>{inr(e.balanceAfter)}</strong></td>
                  {authed && (
                    <td className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => startEdit(e)}>{t(lang, "edit")}</button>
                      <button className="btn danger small" type="button" onClick={() => del(e.kind, e.id)}>{t(lang, "delete")}</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          {filtered.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={5}><strong>{t(lang, "total")} — {t(lang, "closingBalance")}</strong></td>
                <td className="num amt-jama">+ {inr(fJama)}</td>
                <td className="num amt-kharcha">− {inr(fKharcha)}</td>
                <td className="num"><strong>{inr(closingBalance)}</strong></td>
                {authed && <td></td>}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}

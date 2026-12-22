"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDonation, addExpense, addLedger, deleteDonation, deleteExpense, deleteLedger,
  isLoggedIn, updateDonation, updateExpense, updateLedger,
} from "../../lib/api";
import { buildLedger, ledgerData, type LedgerEntry } from "../../lib/data";
import LedgerCards from "../../components/LedgerCards";
import LoadingHisaab from "../../components/LoadingHisaab";
import { t } from "../../lib/i18n";
import { exportLedgerImage, exportLedgerPdf, type LedgerExportData } from "../../lib/ledger-export";
import { useStore } from "../../lib/store";
import { useHinglishField, displayText } from "../../lib/transliterate";
import { EXPENSE_CATEGORIES, inr } from "../../lib/types";

const today = () => new Date().toISOString().slice(0, 10);

// Ledger ki language hamesha Hindi (HRK order 22 Dec 2026) — site ki
// English/हिंदी setting baaki pages par chalegi, ledger par nahi.
const HINDI_MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
function formatHindiDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${HINDI_MONTHS[(m || 1) - 1].slice(0, 4)} ${String(y).slice(2)}`;
}
const HINDI_CATEGORY: Record<string, string> = {
  "Imam Salary": "इमाम की तनख्वाह", "Bijli": "बिजली", "Construction": "निर्माण",
  "Safai": "सफ़ाई", "Misc": "अन्य",
};
const hindiCategory = (c: string) => HINDI_CATEGORY[c] || c;
function formatHindiMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${HINDI_MONTHS[(m || 1) - 1]} ${y}`;
}

type Kind = "donation" | "expense";

interface EntryForm {
  kind: Kind;
  ledgerId: number;
  label: string;
  amount: string;
  date: string;
  detail: string;
  note: string;
}

const blankForm = (kind: Kind, ledgerId = 1): EntryForm => ({
  kind, ledgerId, label: "", amount: "", date: today(), detail: kind === "donation" ? "Cash" : "Misc", note: "",
});

function csvCell(v: string | number): string {
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

// Plain Indian number, no ₹ sign — the Bahi Khata register shows +3,120 / −6,500.
const fmtNum = (n: number) => n.toLocaleString("en-IN");

export default function LedgerPage() {
  const { data, refresh, ready } = useStore();
  const lang = "hi" as const; // sirf ledger ki language Hindi
  const [authed, setAuthed] = useState(false);
  const [monthFilter, setMonthFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | Kind>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<EntryForm>(blankForm("donation"));
  const [editing, setEditing] = useState<{ kind: Kind; id: number } | null>(null);
  // Har ledger ek alag page hai (WordPress page jaisa): /ledger?id=2
  const [selectedLedgerId, setSelectedLedgerId] = useState(1);
  const [newLedger, setNewLedger] = useState({ title: "", slug: "", description: "" });
  const [editLedger, setEditLedger] = useState({ title: "", slug: "", description: "" });
  const [initialSlug, setInitialSlug] = useState("");
  const [editForm, setEditForm] = useState<EntryForm>(blankForm("donation"));

  // Hinglish → हिंदी: same toggle as /admin, shared via localStorage
  // (rm-hinglish), so the choice stays in sync across both pages.
  const [hinglish, setHinglish] = useState<boolean>(() => {
    try { return localStorage.getItem("rm-hinglish") !== "0"; } catch { return true; }
  });
  const toggleHinglish = (v: boolean) => {
    setHinglish(v);
    try { localStorage.setItem("rm-hinglish", v ? "1" : "0"); } catch { /* ignore */ }
  };
  const addLabel = useHinglishField(form.label, (v) => setForm((f) => ({ ...f, label: v })), hinglish);
  const addNote = useHinglishField(form.note, (v) => setForm((f) => ({ ...f, note: v })), hinglish);
  const editLabel = useHinglishField(editForm.label, (v) => setEditForm((f) => ({ ...f, label: v })), hinglish);
  const newLedgerTitle = useHinglishField(newLedger.title, (v) => setNewLedger((f) => ({ ...f, title: v })), hinglish);
  const newLedgerDesc = useHinglishField(newLedger.description, (v) => setNewLedger((f) => ({ ...f, description: v })), hinglish);
  const editLedgerTitle = useHinglishField(editLedger.title, (v) => setEditLedger((f) => ({ ...f, title: v })), hinglish);
  const editLedgerDesc = useHinglishField(editLedger.description, (v) => setEditLedger((f) => ({ ...f, description: v })), hinglish);
  const [exported, setExported] = useState<{ kind: "image" | "pdf"; url: string; filename: string; blob: Blob; canShare: boolean } | null>(null);

  useEffect(() => {
    setAuthed(isLoggedIn());
    // URL naam: /ledger/<slug> (purana ?id= link bhi chalta hai)
    const m = window.location.pathname.match(/^\/ledger\/([^/]+)\/?$/);
    const slugParam = m ? decodeURIComponent(m[1]) : new URLSearchParams(window.location.search).get("slug") || "";
    if (slugParam) setInitialSlug(slugParam);
    const id = parseInt(new URLSearchParams(window.location.search).get("id") || "1", 10);
    if (id > 0) setSelectedLedgerId(id);
  }, []);

  const ledgers = useMemo(() => [...(data.ledgers || [])].sort((a, b) => a.id - b.id), [data.ledgers]);
  const currentLedger = ledgers.find((l) => l.id === selectedLedgerId) || ledgers[0] || { id: 1, slug: "main-ledger", title: "Main Ledger", description: "" };

  // /ledger/<slug> se khula hai to data aate hi wahi ledger select karo.
  useEffect(() => {
    if (!initialSlug) return;
    const found = ledgers.find((l) => l.slug === initialSlug);
    if (found) { setSelectedLedgerId(found.id); setInitialSlug(""); }
  }, [initialSlug, ledgers]);

  // Naam edit form current ledger se sync rakho (sirf ledger badalne par).
  useEffect(() => {
    setEditLedger({ title: currentLedger.title, slug: currentLedger.slug || "", description: currentLedger.description || "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLedger.id]);

  function selectLedger(id: number, slug?: string) {
    setSelectedLedgerId(id);
    setMonthFilter(""); setTypeFilter("all"); setQuery(""); setEditing(null);
    setForm((f) => blankForm(f.kind, id));
    const s = slug || ledgers.find((l) => l.id === id)?.slug;
    try { window.history.replaceState(null, "", s ? `/ledger/${s}` : `/ledger?id=${id}`); } catch { /* ignore */ }
  }

  // A freshly generated file belongs to the current filter — clear it when the filter changes.
  useEffect(() => {
    if (exported) { URL.revokeObjectURL(exported.url); setExported(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthFilter, typeFilter, query, selectedLedgerId]);

  const entries = useMemo(() => buildLedger(ledgerData(data, currentLedger.id)), [data, currentLedger.id]);

  // Traditional ledger order: oldest first, so the running balance grows downward.
  const chronological = useMemo(() => [...entries].reverse(), [entries]);

  const months = useMemo(() => {
    const set = new Set(entries.map((e) => e.date.slice(0, 7)));
    return [...set].sort();
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chronological.filter((e) => {
      if (monthFilter && !e.date.startsWith(monthFilter)) return false;
      if (typeFilter !== "all" && e.kind !== typeFilter) return false;
      if (q && !(e.label + " " + e.detail + " " + e.note + " " + displayText(e.label, "en") + " " + displayText(e.note, "en")).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chronological, monthFilter, typeFilter, query, lang]);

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

  // Vivaran sub-line: donations show the note; expenses show "Category — note".
  // Shown in the site language (English -> Hinglish, Hindi -> Hindi).
  const subLine = (e: LedgerEntry): string => {
    if (e.kind === "donation") return displayText(e.note, lang);
    return e.note ? `${hindiCategory(e.detail)} — ${displayText(e.note, lang)}` : hindiCategory(e.detail);
  };

  function fail(e: unknown) {
    setError(e instanceof Error ? e.message : "Error");
    setOk("");
  }

  function exportData(): LedgerExportData {
    const period = monthFilter ? formatHindiMonth(monthFilter)
      : filtered.length ? `${filtered[0].date} — ${filtered[filtered.length - 1].date}` : "—";
    return {
      entries: filtered,
      openingBalance,
      totalJama: fJama,
      totalKharcha: fKharcha,
      closingBalance,
      masjidName: currentLedger.id === 1 ? data.settings.masjid_name : displayText(currentLedger.title, lang),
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
      const name = `masjid-ledger-${currentLedger.id}.png`;
      const file = new File([blob], name, { type: "image/png" });
      setExported({ kind: "image", url: URL.createObjectURL(blob), filename: name, blob, canShare: canShareFile(file) });
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function savePdf() {
    setError(""); setBusy(true);
    try {
      const blob = await exportLedgerPdf(exportData());
      const name = `masjid-ledger-${currentLedger.id}.pdf`;
      const file = new File([blob], name, { type: "application/pdf" });
      setExported({ kind: "pdf", url: URL.createObjectURL(blob), filename: name, blob, canShare: canShareFile(file) });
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
        await addDonation({ ledger_id: currentLedger.id, donor_name: form.label.trim(), amount, date: form.date, method: form.detail, note: form.note });
      } else {
        await addExpense({ ledger_id: currentLedger.id, title: form.label.trim(), category: form.detail, amount, date: form.date, note: form.note });
      }
      setForm(blankForm(form.kind, currentLedger.id));
      setOk(t(lang, "entrySaved"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  function startEdit(entry: LedgerEntry) {
    setEditing({ kind: entry.kind, id: entry.id });
    setEditForm({ kind: entry.kind, ledgerId: entry.ledger_id, label: entry.label, amount: String(entry.amount), date: entry.date, detail: entry.detail, note: entry.note });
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
        await updateDonation(editing.id, { ledger_id: editForm.ledgerId, donor_name: editForm.label.trim(), amount, date: editForm.date, method: editForm.detail, note: editForm.note });
      } else {
        await updateExpense(editing.id, { ledger_id: editForm.ledgerId, title: editForm.label.trim(), category: editForm.detail, amount, date: editForm.date, note: editForm.note });
      }
      setEditing(null);
      setOk(t(lang, "entrySaved"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function del(kind: Kind, id: number) {
    if (!window.confirm("हटाएँ?")) return;
    setBusy(true);
    try {
      if (kind === "donation") await deleteDonation(id); else await deleteExpense(id);
      if (editing?.id === id) setEditing(null);
      setOk(t(lang, "entryDeleted"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitNewLedger(e: React.FormEvent) {
    e.preventDefault(); setError(""); setOk("");
    if (!newLedger.title.trim()) { setError(t(lang, "ledgerName")); return; }
    setBusy(true);
    try {
      const r = await addLedger({ title: newLedger.title.trim(), slug: newLedger.slug.trim().toLowerCase(), description: newLedger.description.trim() }) as { id?: number; slug?: string } | null;
      setNewLedger({ title: "", slug: "", description: "" });
      setOk(t(lang, "ledgerSaved"));
      await refresh();
      if (r?.id) selectLedger(r.id, r.slug);
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitEditLedger(e: React.FormEvent) {
    e.preventDefault(); setError(""); setOk("");
    if (!editLedger.title.trim()) { setError(t(lang, "ledgerName")); return; }
    setBusy(true);
    try {
      const r = await updateLedger(currentLedger.id, { title: editLedger.title.trim(), slug: editLedger.slug.trim().toLowerCase(), description: editLedger.description.trim() }) as { slug?: string } | null;
      if (r?.slug) { try { window.history.replaceState(null, "", `/ledger/${r.slug}`); } catch { /* ignore */ } }
      setOk(t(lang, "ledgerSaved"));
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function delLedger() {
    if (!window.confirm(`"${currentLedger.title}" — ${t(lang, "deleteLedger")}? ${t(lang, "cannotDeleteLedger")}`)) return;
    setBusy(true); setError(""); setOk("");
    try {
      await deleteLedger(currentLedger.id);
      setOk(t(lang, "ledgerDeleted"));
      selectLedger(1);
      await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  function downloadCSV() {
    const header = ["Ledger", "Date", "Type", "Name / Title", "Method / Category", "Chanda", "Kharcha", "Balance", "Note"];
    const lines = filtered.map((e) => [
      currentLedger.title, e.date, e.kind === "donation" ? "Chanda" : "Kharcha", e.label, e.detail,
      e.kind === "donation" ? e.amount : "", e.kind === "expense" ? e.amount : "",
      e.balanceAfter, e.note,
    ].map(csvCell).join(","));
    const blob = new Blob([[header.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `masjid-ledger-${currentLedger.id}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const sub = t(lang, "ledgerSub")
    .replace("{o}", inr(openingBalance))
    .replace("{c}", inr(closingBalance));

  return (
    <>
      <p className="eyebrow no-print">{t(lang, "ledgerEyebrow")}</p>
      <h2 className="no-print">{t(lang, "ledgerPages")}</h2>
      <p className="muted no-print">{t(lang, "ledgerHelp")}</p>

      {!ready ? <LoadingHisaab forceLang="hi" /> : (<>
      <LedgerCards data={data} lang={lang} selectedId={currentLedger.id} onSelect={selectLedger} />

      <h2 className="no-print">{displayText(currentLedger.title, lang)}</h2>
      {currentLedger.description ? <p className="muted no-print">{displayText(currentLedger.description, lang)}</p> : null}
      <p className="muted no-print">{sub}</p>
      </>)}

      {error && <p className="error no-print">{error}</p>}
      {ok && <p className="success no-print">{ok}</p>}

      {authed && (
        <div className="card no-print">
          <h3>{t(lang, "newLedger")}</h3>
          <form onSubmit={submitNewLedger}>
            <div className="form-row">
              <div>
                <label>{t(lang, "ledgerName")}</label>
                <input value={newLedger.title} onChange={newLedgerTitle.onChange} onBlur={newLedgerTitle.onBlur} placeholder={t(lang, "ledgerNamePlaceholder")} required />
              </div>
              <div>
                <label>{t(lang, "ledgerDescription")}</label>
                <input value={newLedger.description} onChange={newLedgerDesc.onChange} onBlur={newLedgerDesc.onBlur} />
              </div>
              <div>
                <label>{t(lang, "ledgerSlug")}</label>
                <input value={newLedger.slug} onChange={(e) => setNewLedger({ ...newLedger, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder={t(lang, "ledgerSlugPlaceholder")} />
                <small className="muted">{t(lang, "ledgerSlugHelp")}{newLedger.slug || "…"}</small>
              </div>
            </div>
            <button className="btn" type="submit" disabled={busy}>{t(lang, "createLedger")}</button>
          </form>
          <h3 style={{ marginTop: 24 }}>{t(lang, "editLedger")} — {displayText(currentLedger.title, lang)}</h3>
          <form onSubmit={submitEditLedger}>
            <div className="form-row">
              <div>
                <label>{t(lang, "ledgerName")}</label>
                <input value={editLedger.title} onChange={editLedgerTitle.onChange} onBlur={editLedgerTitle.onBlur} required />
              </div>
              <div>
                <label>{t(lang, "ledgerDescription")}</label>
                <input value={editLedger.description} onChange={editLedgerDesc.onChange} onBlur={editLedgerDesc.onBlur} />
              </div>
              <div>
                <label>{t(lang, "ledgerSlug")}</label>
                <input value={editLedger.slug} onChange={(e) => setEditLedger({ ...editLedger, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder={t(lang, "ledgerSlugPlaceholder")} />
                <small className="muted">{t(lang, "ledgerSlugHelp")}{editLedger.slug || "…"}</small>
              </div>
            </div>
            <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
            {currentLedger.id !== 1 && (
              <button className="btn danger" type="button" onClick={delLedger} disabled={busy}>{t(lang, "deleteLedger")}</button>
            )}
          </form>
        </div>
      )}

      {authed && (
        <div className="card no-print">
          <h3>{t(lang, "addEntry")} — {displayText(currentLedger.title, lang)}</h3>
          <label className="hinglish-toggle">
            <input type="checkbox" checked={hinglish} onChange={(e) => toggleHinglish(e.target.checked)} />
            <span><strong>Hinglish → हिंदी</strong> — Roman में टाइप करो, एंट्री हिंदी में सेव होगी। English लिखना हो तो बंद कर दो।</span>
          </label>
          <form onSubmit={submitAdd}>
            <div className="form-row">
              <div>
                <label>{t(lang, "entryType")}</label>
                <select
                  value={form.kind}
                  onChange={(e) => {
                    const kind = e.target.value as Kind;
                    setForm({ ...blankForm(kind, currentLedger.id), label: form.label, amount: form.amount, date: form.date, note: form.note });
                  }}
                >
                  <option value="donation">{t(lang, "jama")}</option>
                  <option value="expense">{t(lang, "kharcha")}</option>
                </select>
              </div>
              <div>
                <label>{form.kind === "donation" ? t(lang, "donorName") : t(lang, "title")}</label>
                <input value={form.label} onChange={addLabel.onChange} onBlur={addLabel.onBlur} required />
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
                    <option value="Cash">नकद (Cash)</option><option value="UPI">UPI</option><option value="Bank">बैंक (Bank)</option>
                  </select>
                ) : (
                  <select value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{hindiCategory(c)}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label>{t(lang, "note")}</label>
                <input value={form.note} onChange={addNote.onChange} onBlur={addNote.onBlur} />
              </div>
            </div>
            <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
          </form>
        </div>
      )}

      {ready && (<>
      <div className="no-print" style={{ marginBottom: 16 }}>
        <div className="filter-row">
          <div>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, "searchLedger")} aria-label={t(lang, "searchLedger")} />
          </div>
          <div>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as "all" | Kind)} aria-label={t(lang, "entryType")}>
              <option value="all">{t(lang, "typeAll")}</option>
              <option value="donation">{t(lang, "typeJamaOnly")}</option>
              <option value="expense">{t(lang, "typeKharchaOnly")}</option>
            </select>
          </div>
          <div>
            <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} aria-label={t(lang, "month")}>
              <option value="">{t(lang, "monthAll")}</option>
              {months.map((m) => <option key={m} value={m}>{formatHindiMonth(m)}</option>)}
            </select>
          </div>
        </div>
        <div className="export-row">
          <button className="btn btn-solid btn-csv" type="button" onClick={downloadCSV}>{t(lang, "csvBtn")}</button>
          <button className="btn btn-solid btn-img" type="button" onClick={saveImage} disabled={busy}>{t(lang, "imageBtn")}</button>
          <button className="btn btn-solid btn-pdf" type="button" onClick={savePdf} disabled={busy}>{t(lang, "pdfBtn")}</button>
          <button className="btn btn-solid btn-print" type="button" onClick={() => window.print()}>{t(lang, "printBtn")}</button>
        </div>
      </div>

      {exported && (
        <div className="card no-print">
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

      <div className="ledger-unit">
        <div className="register-banner">
          <strong>{currentLedger.id === 1 ? `${data.settings.masjid_name.replace(" Ghanghori", "")} — गाँव ${data.settings.village}` : `${displayText(currentLedger.title, lang)} — गाँव ${data.settings.village}`}</strong>
          <span>{t(lang, "registerBannerSub")}</span>
        </div>
        <div className="card table-wrap ledger-wrap">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>{t(lang, "srNo")}</th><th>{t(lang, "tareekh")}</th><th>{t(lang, "vivaran")}</th>
              <th className="num">{t(lang, "jamaCol")}</th>
              <th className="num">{t(lang, "kharchaCol")}</th>
              <th className="num">{t(lang, "sheshCol")}</th>
              {authed && <th></th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={authed ? 7 : 6} className="muted">{t(lang, "noEntries")}</td></tr>
            )}
            {filtered.length > 0 && (
              <tr className="opening-row">
                <td colSpan={3}><strong>{t(lang, "openingBalance")}</strong></td>
                <td></td><td></td>
                <td className="num"><strong>{inr(openingBalance)}</strong></td>
                {authed && <td></td>}
              </tr>
            )}
            {filtered.map((e, i) => {
              const isEditing = editing?.kind === e.kind && editing?.id === e.id;
              const subline = subLine(e);
              if (isEditing) {
                return (
                  <tr key={`${e.kind}-${e.id}`}>
                    <td>—</td>
                    <td><input type="date" value={editForm.date} onChange={(ev) => setEditForm({ ...editForm, date: ev.target.value })} required /></td>
                    <td>
                      <input value={editForm.label} onChange={editLabel.onChange} onBlur={editLabel.onBlur} required />
                      {editForm.kind === "donation" ? (
                        <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })} style={{ marginTop: 6 }}>
                          <option value="Cash">नकद (Cash)</option><option value="UPI">UPI</option><option value="Bank">बैंक (Bank)</option>
                        </select>
                      ) : (
                        <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })} style={{ marginTop: 6 }}>
                          {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{hindiCategory(c)}</option>)}
                        </select>
                      )}
                    </td>
                    {e.kind === "donation" ? (
                      <td className="num"><input type="number" min={1} value={editForm.amount} onChange={(ev) => setEditForm({ ...editForm, amount: ev.target.value })} required /></td>
                    ) : (
                      <td className="num dash">—</td>
                    )}
                    {e.kind === "expense" ? (
                      <td className="num"><input type="number" min={1} value={editForm.amount} onChange={(ev) => setEditForm({ ...editForm, amount: ev.target.value })} required /></td>
                    ) : (
                      <td className="num dash">—</td>
                    )}
                    <td className="num">{inr(e.balanceAfter)}</td>
                    <td className="row-actions">
                      <button className="btn small" type="button" onClick={() => submitEdit()} disabled={busy}>{t(lang, "save")}</button>
                      <button className="btn secondary small" type="button" onClick={() => setEditing(null)}>{t(lang, "cancel")}</button>
                    </td>
                  </tr>
                );
              }
              return (
                <tr key={`${e.kind}-${e.id}`}>
                  <td>{i + 1}</td>
                  <td>{formatHindiDate(e.date)}</td>
                  <td><strong>{displayText(e.label, lang)}</strong>{subline ? <><br /><small>{subline}</small></> : null}</td>
                  <td className={e.kind === "donation" ? "num amt-jama" : "num dash"}>{e.kind === "donation" ? `+${fmtNum(e.amount)}` : "—"}</td>
                  <td className={e.kind === "expense" ? "num amt-kharcha" : "num dash"}>{e.kind === "expense" ? `−${fmtNum(e.amount)}` : "—"}</td>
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
              <tr className="total-row">
                <td colSpan={3}><strong>{t(lang, "total")}</strong></td>
                <td className="num amt-jama"><strong>{inr(fJama)}</strong></td>
                <td className="num amt-kharcha"><strong>{inr(fKharcha)}</strong></td>
                <td></td>
                {authed && <td></td>}
              </tr>
              <tr className="closing-row">
                <td colSpan={5}><strong>{t(lang, "closingBalance")}</strong></td>
                <td className="num"><strong>{inr(closingBalance)}</strong></td>
                {authed && <td></td>}
              </tr>
            </tfoot>
          )}
        </table>
        </div>
      </div>

      {/* Mobile card view — same entries, no horizontal scroll */}
      <div className="ledger-cards">
        <div className="ledger-card ledger-card-head">
          <strong>{currentLedger.id === 1 ? `${data.settings.masjid_name.replace(" Ghanghori", "")} — गाँव ${data.settings.village}` : `${displayText(currentLedger.title, lang)} — गाँव ${data.settings.village}`}</strong>
          <span>{t(lang, "registerBannerSub")}</span>
        </div>
        {filtered.length === 0 && (
          <div className="ledger-card"><p className="muted" style={{ margin: 0 }}>{t(lang, "noEntries")}</p></div>
        )}
        {filtered.length > 0 && (
          <div className="ledger-card ledger-summary">
            <span>{t(lang, "openingBalance")}</span>
            <strong>{inr(openingBalance)}</strong>
          </div>
        )}
        {filtered.map((e, i) => {
          const isEditing = editing?.kind === e.kind && editing?.id === e.id;
          const subline = subLine(e);
          if (isEditing) {
            return (
              <div className="ledger-card" key={`${e.kind}-${e.id}`}>
                <div className="form-row" style={{ gridTemplateColumns: "1fr 1fr" }}>
                  <div>
                    <label>{t(lang, "date")}</label>
                    <input type="date" value={editForm.date} onChange={(ev) => setEditForm({ ...editForm, date: ev.target.value })} required />
                  </div>
                  <div>
                    <label>{t(lang, "amount")} (₹)</label>
                    <input type="number" min={1} value={editForm.amount} onChange={(ev) => setEditForm({ ...editForm, amount: ev.target.value })} required />
                  </div>
                </div>
                <label>{editForm.kind === "donation" ? t(lang, "donorName") : t(lang, "title")}</label>
                <input value={editForm.label} onChange={editLabel.onChange} onBlur={editLabel.onBlur} required />
                <label>{editForm.kind === "donation" ? t(lang, "method") : t(lang, "category")}</label>
                {editForm.kind === "donation" ? (
                  <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })}>
                    <option value="Cash">नकद (Cash)</option><option value="UPI">UPI</option><option value="Bank">बैंक (Bank)</option>
                  </select>
                ) : (
                  <select value={editForm.detail} onChange={(ev) => setEditForm({ ...editForm, detail: ev.target.value })}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{hindiCategory(c)}</option>)}
                  </select>
                )}
                <div style={{ marginTop: 12 }}>
                  <button className="btn small" type="button" onClick={() => submitEdit()} disabled={busy}>{t(lang, "save")}</button>
                  <button className="btn secondary small" type="button" onClick={() => setEditing(null)}>{t(lang, "cancel")}</button>
                </div>
              </div>
            );
          }
          return (
            <div className="ledger-card" key={`${e.kind}-${e.id}`}>
              <div className="ledger-card-top">
                <strong>{i + 1}. {displayText(e.label, lang)}</strong>
                <span className="muted">{formatHindiDate(e.date)}</span>
              </div>
              {subline ? <p className="ledger-card-sub">{subline}</p> : null}
              <div className="ledger-card-amounts">
                {e.kind === "donation" ? (
                  <span className="amt-jama">+{fmtNum(e.amount)}</span>
                ) : (
                  <span className="amt-kharcha">−{fmtNum(e.amount)}</span>
                )}
                <span className="ledger-card-balance">{t(lang, "sheshCol")}: <strong>{inr(e.balanceAfter)}</strong></span>
              </div>
              {authed && (
                <div className="ledger-card-actions">
                  <button className="btn secondary small" type="button" onClick={() => startEdit(e)}>{t(lang, "edit")}</button>
                  <button className="btn danger small" type="button" onClick={() => del(e.kind, e.id)}>{t(lang, "delete")}</button>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length > 0 && (
          <>
            <div className="ledger-card ledger-summary">
              <span>{t(lang, "total")}</span>
              <strong>
                <span className="amt-jama">+{fmtNum(fJama)}</span>
                {" / "}
                <span className="amt-kharcha">−{fmtNum(fKharcha)}</span>
              </strong>
            </div>
            <div className="ledger-card ledger-summary ledger-closing">
              <span>{t(lang, "closingBalance")}</span>
              <strong>{inr(closingBalance)}</strong>
            </div>
          </>
        )}
      </div>
    </>)}
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addAnnouncement, addDonation, addExpense, addLedger, adminLogin,
  deleteAnnouncement, deleteDonation, deleteExpense, deleteLedger, isLoggedIn, logout,
  saveSettings, updateAnnouncement, updateDonation, updateExpense, updateLedger,
} from "../../lib/api";
import LedgerCards from "../../components/LedgerCards";
import LoadingHisaab from "../../components/LoadingHisaab";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";
import { EXPENSE_CATEGORIES, type Settings } from "../../lib/types";
import { useHinglishField, displayText } from "../../lib/transliterate";

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminPage() {
  const { lang, data, refresh, ready } = useStore();
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<"dashboard" | "settings">("dashboard");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [selectedLedgerId, setSelectedLedgerId] = useState(1);
  const [newLedger, setNewLedger] = useState({ title: "", slug: "", description: "" });
  const [editLedger, setEditLedger] = useState({ title: "", slug: "", description: "" });
  const [dForm, setDForm] = useState({ id: 0, ledger_id: 1, donor_name: "", amount: "", date: today(), method: "Cash", note: "" });
  const [eForm, setEForm] = useState({ id: 0, ledger_id: 1, title: "", category: "Misc", amount: "", date: today(), note: "" });
  const [aForm, setAForm] = useState({ id: 0, title: "", body: "", date: today() });
  const [sForm, setSForm] = useState<Settings>(data.settings);

  // Hinglish → हिंदी: type in Roman, the entry is saved in Devanagari.
  // Default ON (HRK asked for it); choice is remembered on this device.
  const [hinglish, setHinglish] = useState<boolean>(() => {
    try { return localStorage.getItem("rm-hinglish") !== "0"; } catch { return true; }
  });
  const toggleHinglish = (v: boolean) => {
    setHinglish(v);
    try { localStorage.setItem("rm-hinglish", v ? "1" : "0"); } catch { /* ignore */ }
  };

  // Transliteration-aware handlers for the text fields.
  const dName = useHinglishField(dForm.donor_name, (v) => setDForm((f) => ({ ...f, donor_name: v })), hinglish);
  const dNote = useHinglishField(dForm.note, (v) => setDForm((f) => ({ ...f, note: v })), hinglish);
  const eTitle = useHinglishField(eForm.title, (v) => setEForm((f) => ({ ...f, title: v })), hinglish);
  const eNote = useHinglishField(eForm.note, (v) => setEForm((f) => ({ ...f, note: v })), hinglish);
  const aTitle = useHinglishField(aForm.title, (v) => setAForm((f) => ({ ...f, title: v })), hinglish);
  const aBody = useHinglishField(aForm.body, (v) => setAForm((f) => ({ ...f, body: v })), hinglish);
  const newLedgerTitle = useHinglishField(newLedger.title, (v) => setNewLedger((f) => ({ ...f, title: v })), hinglish);
  const newLedgerDesc = useHinglishField(newLedger.description, (v) => setNewLedger((f) => ({ ...f, description: v })), hinglish);
  const editLedgerTitle = useHinglishField(editLedger.title, (v) => setEditLedger((f) => ({ ...f, title: v })), hinglish);
  const editLedgerDesc = useHinglishField(editLedger.description, (v) => setEditLedger((f) => ({ ...f, description: v })), hinglish);

  const ledgers = useMemo(() => [...(data.ledgers || [])].sort((a, b) => a.id - b.id), [data.ledgers]);
  const currentLedger = ledgers.find((l) => l.id === selectedLedgerId) || ledgers[0] || { id: 1, slug: "main-ledger", title: "Main Ledger", description: "" };
  const ledgerDonations = data.donations.filter((d) => (d.ledger_id || 1) === currentLedger.id);
  const ledgerExpenses = data.expenses.filter((e) => (e.ledger_id || 1) === currentLedger.id);

  useEffect(() => {
    setEditLedger({ title: currentLedger.title, slug: currentLedger.slug || "", description: currentLedger.description || "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLedger.id]);

  function selectLedger(id: number) {
    setSelectedLedgerId(id);
    setDForm((f) => (f.id ? f : { ...f, ledger_id: id }));
    setEForm((f) => (f.id ? f : { ...f, ledger_id: id }));
  }

  useEffect(() => {
    setAuthed(isLoggedIn());
  }, []);

  useEffect(() => { setSForm(data.settings); }, [data.settings]);

  function fail(e: unknown) {
    setError(e instanceof Error ? e.message : "Error");
    setOk("");
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setOk("");
    setBusy(true);
    try {
      await adminLogin(username.trim(), password);
      setAuthed(true);
    } catch { setError(t(lang, "wrongLogin")); } finally { setBusy(false); }
  }

  function handleLogout() { logout(); setAuthed(false); setUsername(""); setPassword(""); }

  async function submitDonation(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = { ledger_id: dForm.ledger_id || currentLedger.id, donor_name: dForm.donor_name || "Anonymous", amount: parseInt(dForm.amount, 10), date: dForm.date, method: dForm.method, note: dForm.note };
      if (dForm.id) await updateDonation(dForm.id, body); else await addDonation(body);
      setDForm({ id: 0, ledger_id: currentLedger.id, donor_name: "", amount: "", date: today(), method: "Cash", note: "" });
      setOk(t(lang, "entrySaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = { ledger_id: eForm.ledger_id || currentLedger.id, title: eForm.title, category: eForm.category, amount: parseInt(eForm.amount, 10), date: eForm.date, note: eForm.note };
      if (eForm.id) await updateExpense(eForm.id, body); else await addExpense(body);
      setEForm({ id: 0, ledger_id: currentLedger.id, title: "", category: "Misc", amount: "", date: today(), note: "" });
      setOk(t(lang, "entrySaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitAnnouncement(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = { title: aForm.title, body: aForm.body, date: aForm.date };
      if (aForm.id) await updateAnnouncement(aForm.id, body); else await addAnnouncement(body);
      setAForm({ id: 0, title: "", body: "", date: today() });
      setOk(t(lang, "entrySaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitSettings(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      await saveSettings(sForm);
      setOk(t(lang, "settingsSaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitNewLedger(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const r = await addLedger({ title: newLedger.title.trim(), slug: newLedger.slug.trim().toLowerCase(), description: newLedger.description.trim() }) as { id?: number } | null;
      setNewLedger({ title: "", slug: "", description: "" });
      setOk(t(lang, "ledgerSaved")); await refresh();
      if (r?.id) selectLedger(r.id);
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitEditLedger(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      await updateLedger(currentLedger.id, { title: editLedger.title.trim(), slug: editLedger.slug.trim().toLowerCase(), description: editLedger.description.trim() });
      setOk(t(lang, "ledgerSaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function delLedger() {
    if (!window.confirm(`"${currentLedger.title}" — ${t(lang, "deleteLedger")}? ${t(lang, "cannotDeleteLedger")}`)) return;
    setBusy(true); setError("");
    try {
      await deleteLedger(currentLedger.id);
      setOk(t(lang, "ledgerDeleted")); selectLedger(1); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function del(kind: "d" | "e" | "a", id: number) {
    if (!window.confirm("Delete? / Hatayein?")) return;
    setBusy(true);
    try {
      if (kind === "d") await deleteDonation(id);
      if (kind === "e") await deleteExpense(id);
      if (kind === "a") await deleteAnnouncement(id);
      setOk(t(lang, "entryDeleted")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  if (!authed) {
    return (
      <>
        <h1>{t(lang, "adminLogin")}</h1>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleLogin} className="card" style={{ maxWidth: 480 }}>
          <label>{t(lang, "username")}</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} autoComplete="username" />
          <label>{t(lang, "password")}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="current-password" />
          <button className="btn" type="submit" disabled={busy}>{t(lang, "login")}</button>
        </form>
      </>
    );
  }

  const timeFields: (keyof Settings)[] = ["fajr", "zohar", "asr", "maghrib", "isha", "jumuah"];

  return (
    <>
      <h1>{t(lang, "adminTitle")}</h1>
      <p>
        <button className="btn secondary small" type="button" onClick={handleLogout}>{t(lang, "logout")}</button>
      </p>
      {error && <p className="error">{error}</p>}
      {ok && <p className="success">{ok}</p>}

      <div className="tabs">
        <button type="button" className={tab === "dashboard" ? "tab-btn active" : "tab-btn"} onClick={() => setTab("dashboard")}>{t(lang, "dashboard")}</button>
        <button type="button" className={tab === "settings" ? "tab-btn active" : "tab-btn"} onClick={() => setTab("settings")}>{t(lang, "settingsTab")}</button>
      </div>

      <label className="hinglish-toggle">
        <input type="checkbox" checked={hinglish} onChange={(e) => toggleHinglish(e.target.checked)} />
        <span><strong>Hinglish → हिंदी</strong> — Roman me type karo, entry Hindi me save hogi. English likhna ho to band kar do.</span>
      </label>

      {tab === "dashboard" && (
        <>
          <h2>{t(lang, "ledgerPages")}</h2>
          <p className="muted">{t(lang, "ledgerHelp")}</p>
          {ready ? <LedgerCards data={data} lang={lang} selectedId={currentLedger.id} onSelect={selectLedger} /> : <LoadingHisaab />}
          <div className="card">
            <h3>{t(lang, "newLedger")}</h3>
            <form onSubmit={submitNewLedger}>
              <div className="form-row">
                <div><label>{t(lang, "ledgerName")}</label><input value={newLedger.title} onChange={newLedgerTitle.onChange} onBlur={newLedgerTitle.onBlur} placeholder={t(lang, "ledgerNamePlaceholder")} required /></div>
                <div><label>{t(lang, "ledgerDescription")}</label><input value={newLedger.description} onChange={newLedgerDesc.onChange} onBlur={newLedgerDesc.onBlur} /></div>
                <div><label>{t(lang, "ledgerSlug")}</label><input value={newLedger.slug} onChange={(e) => setNewLedger({ ...newLedger, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder={t(lang, "ledgerSlugPlaceholder")} /><small className="muted">{t(lang, "ledgerSlugHelp")}{newLedger.slug || "…"}</small></div>
              </div>
              <button className="btn" type="submit" disabled={busy}>{t(lang, "createLedger")}</button>
            </form>
            <h3 style={{ marginTop: 24 }}>{t(lang, "editLedger")} — {displayText(currentLedger.title, lang)}</h3>
            <form onSubmit={submitEditLedger}>
              <div className="form-row">
                <div><label>{t(lang, "ledgerName")}</label><input value={editLedger.title} onChange={editLedgerTitle.onChange} onBlur={editLedgerTitle.onBlur} required /></div>
                <div><label>{t(lang, "ledgerDescription")}</label><input value={editLedger.description} onChange={editLedgerDesc.onChange} onBlur={editLedgerDesc.onBlur} /></div>
                <div><label>{t(lang, "ledgerSlug")}</label><input value={editLedger.slug} onChange={(e) => setEditLedger({ ...editLedger, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder={t(lang, "ledgerSlugPlaceholder")} /><small className="muted">{t(lang, "ledgerSlugHelp")}{editLedger.slug || "…"}</small></div>
              </div>
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {currentLedger.id !== 1 && <button className="btn danger" type="button" onClick={delLedger} disabled={busy}>{t(lang, "deleteLedger")}</button>}
            </form>
          </div>

          <div className="card">
            <h3>{dForm.id ? `${t(lang, "edit")} — ${t(lang, "addChanda")}` : t(lang, "addChanda")} — {displayText(currentLedger.title, lang)}</h3>
            <form onSubmit={submitDonation}>
              <div className="form-row">
                <div><label>{t(lang, "donorName")}</label><input value={dForm.donor_name} onChange={dName.onChange} onBlur={dName.onBlur} /></div>
                <div><label>{t(lang, "amount")} (₹)</label><input type="number" min={1} value={dForm.amount} onChange={(e) => setDForm({ ...dForm, amount: e.target.value })} required /></div>
                <div><label>{t(lang, "date")}</label><input type="date" value={dForm.date} onChange={(e) => setDForm({ ...dForm, date: e.target.value })} required /></div>
                <div><label>{t(lang, "method")}</label>
                  <select value={dForm.method} onChange={(e) => setDForm({ ...dForm, method: e.target.value })}>
                    <option>Cash</option><option>UPI</option><option>Bank</option>
                  </select>
                </div>
                <div><label>{t(lang, "selectLedger")}</label>
                  <select value={dForm.ledger_id} onChange={(e) => setDForm({ ...dForm, ledger_id: parseInt(e.target.value, 10) })}>
                    {ledgers.map((l) => <option key={l.id} value={l.id}>{displayText(l.title, lang)}</option>)}
                  </select>
                </div>
              </div>
              <label>{t(lang, "note")}</label>
              <input value={dForm.note} onChange={dNote.onChange} onBlur={dNote.onBlur} />
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {dForm.id > 0 && <button className="btn secondary" type="button" onClick={() => setDForm({ id: 0, ledger_id: currentLedger.id, donor_name: "", amount: "", date: today(), method: "Cash", note: "" })}>{t(lang, "cancel")}</button>}
            </form>
          </div>

          <div className="card">
            <h3>{eForm.id ? `${t(lang, "edit")} — ${t(lang, "addKharcha")}` : t(lang, "addKharcha")} — {displayText(currentLedger.title, lang)}</h3>
            <form onSubmit={submitExpense}>
              <div className="form-row">
                <div><label>{t(lang, "title")}</label><input value={eForm.title} onChange={eTitle.onChange} onBlur={eTitle.onBlur} required /></div>
                <div><label>{t(lang, "category")}</label>
                  <select value={eForm.category} onChange={(e) => setEForm({ ...eForm, category: e.target.value })}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div><label>{t(lang, "amount")} (₹)</label><input type="number" min={1} value={eForm.amount} onChange={(e) => setEForm({ ...eForm, amount: e.target.value })} required /></div>
                <div><label>{t(lang, "date")}</label><input type="date" value={eForm.date} onChange={(e) => setEForm({ ...eForm, date: e.target.value })} required /></div>
                <div><label>{t(lang, "selectLedger")}</label>
                  <select value={eForm.ledger_id} onChange={(e) => setEForm({ ...eForm, ledger_id: parseInt(e.target.value, 10) })}>
                    {ledgers.map((l) => <option key={l.id} value={l.id}>{displayText(l.title, lang)}</option>)}
                  </select>
                </div>
              </div>
              <label>{t(lang, "note")}</label>
              <input value={eForm.note} onChange={eNote.onChange} onBlur={eNote.onBlur} />
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {eForm.id > 0 && <button className="btn secondary" type="button" onClick={() => setEForm({ id: 0, ledger_id: currentLedger.id, title: "", category: "Misc", amount: "", date: today(), note: "" })}>{t(lang, "cancel")}</button>}
            </form>
          </div>

          <div className="card">
            <h3>{aForm.id ? `${t(lang, "edit")} — ${t(lang, "addAnnouncement")}` : t(lang, "addAnnouncement")}</h3>
            <form onSubmit={submitAnnouncement}>
              <label>{t(lang, "title")}</label>
              <input value={aForm.title} onChange={aTitle.onChange} onBlur={aTitle.onBlur} required />
              <label>{t(lang, "body")}</label>
              <textarea rows={3} value={aForm.body} onChange={aBody.onChange} onBlur={aBody.onBlur} />
              <label>{t(lang, "date")}</label>
              <input type="date" value={aForm.date} onChange={(e) => setAForm({ ...aForm, date: e.target.value })} required />
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {aForm.id > 0 && <button className="btn secondary" type="button" onClick={() => setAForm({ id: 0, title: "", body: "", date: today() })}>{t(lang, "cancel")}</button>}
            </form>
          </div>

          {!ready ? <LoadingHisaab /> : (<>
          <h2>{t(lang, "chandaList")} — {displayText(currentLedger.title, lang)}</h2>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>{t(lang, "donor")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th>{t(lang, "method")}</th><th></th></tr></thead>
              <tbody>
                {ledgerDonations.map((d) => (
                  <tr key={d.id}>
                    <td>{displayText(d.donor_name, lang)}</td><td className="num">{inr(d.amount)}</td><td>{d.date}</td><td>{d.method}</td>
                    <td className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => setDForm({ id: d.id, ledger_id: d.ledger_id || 1, donor_name: d.donor_name, amount: String(d.amount), date: d.date, method: d.method, note: d.note })}>{t(lang, "edit")}</button>
                      <button className="btn danger small" type="button" onClick={() => del("d", d.id)}>{t(lang, "delete")}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{t(lang, "kharchaList")} — {displayText(currentLedger.title, lang)}</h2>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>{t(lang, "title")}</th><th>{t(lang, "category")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th></th></tr></thead>
              <tbody>
                {ledgerExpenses.map((e) => (
                  <tr key={e.id}>
                    <td>{displayText(e.title, lang)}</td><td>{displayText(e.category, lang)}</td><td className="num">{inr(e.amount)}</td><td>{e.date}</td>
                    <td className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => setEForm({ id: e.id, ledger_id: e.ledger_id || 1, title: e.title, category: e.category, amount: String(e.amount), date: e.date, note: e.note })}>{t(lang, "edit")}</button>
                      <button className="btn danger small" type="button" onClick={() => del("e", e.id)}>{t(lang, "delete")}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{t(lang, "announcements")}</h2>
          {data.announcements.map((a) => (
            <div className="card" key={a.id}>
              <h3>{displayText(a.title, lang)}</h3><p>{displayText(a.body, lang)}</p><small>{a.date}</small>
              <p>
                <button className="btn secondary small" type="button" onClick={() => setAForm({ id: a.id, title: a.title, body: a.body, date: a.date })}>{t(lang, "edit")}</button>
                <button className="btn danger small" type="button" onClick={() => del("a", a.id)}>{t(lang, "delete")}</button>
              </p>
            </div>
          ))}
          </>)}
        </>
      )}

      {tab === "settings" && (
        <div className="card">
          <h3>{t(lang, "masjidSettings")}</h3>
          <form onSubmit={submitSettings}>
            <label>{t(lang, "masjidName")}</label>
            <input value={sForm.masjid_name} onChange={(e) => setSForm({ ...sForm, masjid_name: e.target.value })} required />
            <div className="form-row">
              <div><label>{t(lang, "village")}</label><input value={sForm.village} onChange={(e) => setSForm({ ...sForm, village: e.target.value })} /></div>
              <div><label>{t(lang, "phone")}</label><input value={sForm.phone} onChange={(e) => setSForm({ ...sForm, phone: e.target.value })} /></div>
            </div>
            <label>{t(lang, "address")}</label>
            <input value={sForm.address} onChange={(e) => setSForm({ ...sForm, address: e.target.value })} />
            <label>{t(lang, "about")}</label>
            <textarea rows={4} value={sForm.about} onChange={(e) => setSForm({ ...sForm, about: e.target.value })} />
            <h3 style={{ marginTop: 20 }}>{t(lang, "namazTimings")}</h3>
            <div className="form-row">
              {timeFields.map((f) => (
                <div key={f}>
                  <label>{t(lang, f)}</label>
                  <input type="time" value={sForm[f]} onChange={(e) => setSForm({ ...sForm, [f]: e.target.value })} required />
                </div>
              ))}
            </div>
            <button className="btn" type="submit" disabled={busy}>{t(lang, "saveSettings")}</button>
          </form>
        </div>
      )}
    </>
  );
}

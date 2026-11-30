"use client";

import { useEffect, useState } from "react";
import {
  addAnnouncement, addDonation, addExpense, adminLogin,
  deleteAnnouncement, deleteDonation, deleteExpense, isLoggedIn, logout,
  saveSettings, updateAnnouncement, updateDonation, updateExpense,
} from "../../lib/api";
import { inr } from "../../lib/types";
import { t } from "../../lib/i18n";
import { useStore } from "../../lib/store";
import { EXPENSE_CATEGORIES, type Settings } from "../../lib/types";
import { transliterateText, useHinglishField } from "../../lib/transliterate";

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminPage() {
  const { lang, data, refresh } = useStore();
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<"dashboard" | "settings">("dashboard");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [dForm, setDForm] = useState({ id: 0, donor_name: "", amount: "", date: today(), method: "Cash", note: "" });
  const [eForm, setEForm] = useState({ id: 0, title: "", category: "Misc", amount: "", date: today(), note: "" });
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

  // Final safety net: convert any Latin words left in the text fields
  // before saving, so a pasted or fast-typed entry still lands in Hindi.
  async function toHindi(text: string) {
    return hinglish ? transliterateText(text) : text;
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
      const body = { donor_name: (await toHindi(dForm.donor_name)) || "Anonymous", amount: parseInt(dForm.amount, 10), date: dForm.date, method: dForm.method, note: await toHindi(dForm.note) };
      if (dForm.id) await updateDonation(dForm.id, body); else await addDonation(body);
      setDForm({ id: 0, donor_name: "", amount: "", date: today(), method: "Cash", note: "" });
      setOk(t(lang, "entrySaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = { title: await toHindi(eForm.title), category: eForm.category, amount: parseInt(eForm.amount, 10), date: eForm.date, note: await toHindi(eForm.note) };
      if (eForm.id) await updateExpense(eForm.id, body); else await addExpense(body);
      setEForm({ id: 0, title: "", category: "Misc", amount: "", date: today(), note: "" });
      setOk(t(lang, "entrySaved")); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function submitAnnouncement(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = { title: await toHindi(aForm.title), body: await toHindi(aForm.body), date: aForm.date };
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
          <div className="card">
            <h3>{dForm.id ? `${t(lang, "edit")} — ${t(lang, "addChanda")}` : t(lang, "addChanda")}</h3>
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
              </div>
              <label>{t(lang, "note")}</label>
              <input value={dForm.note} onChange={dNote.onChange} onBlur={dNote.onBlur} />
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {dForm.id > 0 && <button className="btn secondary" type="button" onClick={() => setDForm({ id: 0, donor_name: "", amount: "", date: today(), method: "Cash", note: "" })}>{t(lang, "cancel")}</button>}
            </form>
          </div>

          <div className="card">
            <h3>{eForm.id ? `${t(lang, "edit")} — ${t(lang, "addKharcha")}` : t(lang, "addKharcha")}</h3>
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
              </div>
              <label>{t(lang, "note")}</label>
              <input value={eForm.note} onChange={eNote.onChange} onBlur={eNote.onBlur} />
              <button className="btn" type="submit" disabled={busy}>{t(lang, "save")}</button>
              {eForm.id > 0 && <button className="btn secondary" type="button" onClick={() => setEForm({ id: 0, title: "", category: "Misc", amount: "", date: today(), note: "" })}>{t(lang, "cancel")}</button>}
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

          <h2>{t(lang, "chandaList")}</h2>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>{t(lang, "donor")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th>{t(lang, "method")}</th><th></th></tr></thead>
              <tbody>
                {data.donations.map((d) => (
                  <tr key={d.id}>
                    <td>{d.donor_name}</td><td className="num">{inr(d.amount)}</td><td>{d.date}</td><td>{d.method}</td>
                    <td className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => setDForm({ id: d.id, donor_name: d.donor_name, amount: String(d.amount), date: d.date, method: d.method, note: d.note })}>{t(lang, "edit")}</button>
                      <button className="btn danger small" type="button" onClick={() => del("d", d.id)}>{t(lang, "delete")}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{t(lang, "kharchaList")}</h2>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>{t(lang, "title")}</th><th>{t(lang, "category")}</th><th className="num">{t(lang, "amount")}</th><th>{t(lang, "date")}</th><th></th></tr></thead>
              <tbody>
                {data.expenses.map((e) => (
                  <tr key={e.id}>
                    <td>{e.title}</td><td>{e.category}</td><td className="num">{inr(e.amount)}</td><td>{e.date}</td>
                    <td className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => setEForm({ id: e.id, title: e.title, category: e.category, amount: String(e.amount), date: e.date, note: e.note })}>{t(lang, "edit")}</button>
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
              <h3>{a.title}</h3><p>{a.body}</p><small>{a.date}</small>
              <p>
                <button className="btn secondary small" type="button" onClick={() => setAForm({ id: a.id, title: a.title, body: a.body, date: a.date })}>{t(lang, "edit")}</button>
                <button className="btn danger small" type="button" onClick={() => del("a", a.id)}>{t(lang, "delete")}</button>
              </p>
            </div>
          ))}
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

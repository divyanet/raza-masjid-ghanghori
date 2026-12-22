"use client";

import { t } from "../lib/i18n";
import { useStore } from "../lib/store";

// Asli hisaab load hone tak ye dikhta hai — purane seed totals kabhi nahi.
export default function LoadingHisaab({ forceLang }: { forceLang?: "en" | "hi" } = {}) {
  const { lang: siteLang, loadError, refresh } = useStore();
  const lang = forceLang || siteLang;
  return (
    <div className="card no-print" style={{ textAlign: "center", padding: 32 }}>
      {loadError ? (
        <>
          <p className="error">{t(lang, "loadError")}</p>
          <button className="btn" type="button" onClick={() => refresh()}>{t(lang, "retry")}</button>
        </>
      ) : (
        <p className="muted" style={{ margin: 0, fontWeight: 600 }}>{t(lang, "loadingHisaab")}</p>
      )}
    </div>
  );
}

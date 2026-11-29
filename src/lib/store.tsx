"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { IS_LIVE, LS_DATA, loadData } from "./api";
import { SEED_DATA } from "./data";
import type { Lang, MasjidData } from "./types";

interface Store {
  lang: Lang;
  setLang: (l: Lang) => void;
  data: MasjidData;
  loading: boolean;
  refresh: () => Promise<void>;
  isLive: boolean;
}

const Ctx = createContext<Store>({
  lang: "en",
  setLang: () => {},
  data: SEED_DATA,
  loading: false,
  refresh: async () => {},
  isLive: IS_LIVE,
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [data, setData] = useState<MasjidData>(SEED_DATA);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rm-lang") as Lang | null;
      if (saved === "en" || saved === "hi") setLangState(saved);
    } catch { /* ignore */ }
    refresh();
    // New entries must show immediately: re-load data when it changes in
    // another tab (admin open in a second tab), and when the user switches
    // back to this tab. Without this, a tab opened before the entry was
    // added kept showing the old hisaab until a manual refresh.
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_DATA) refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = "ltr";
    try { localStorage.setItem("rm-lang", lang); } catch { /* ignore */ }
  }, [lang]);

  async function refresh() {
    setLoading(true);
    try {
      setData(await loadData());
    } catch {
      // Live API unreachable — keep seed/demo data visible instead of a blank page.
    } finally {
      setLoading(false);
    }
  }

  return (
    <Ctx.Provider value={{ lang, setLang: setLangState, data, loading, refresh, isLive: IS_LIVE }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  return useContext(Ctx);
}

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { IS_LIVE, loadData } from "./api";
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
      if (saved === "en" || saved === "hi" || saved === "ur") setLangState(saved);
    } catch { /* ignore */ }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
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

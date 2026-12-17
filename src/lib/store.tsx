"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { IS_LIVE, LS_DATA, loadData, normalizeData } from "./api";
import { SEED_DATA } from "./data";
import type { Lang, MasjidData } from "./types";

interface Store {
  lang: Lang;
  setLang: (l: Lang) => void;
  data: MasjidData;
  loading: boolean;
  // ready = asli (live ya cache) hisaab screen par hai. Ready hone se pehle
  // pages totals/entries nahi dikhate — warna static HTML ke purane seed
  // totals (₹1,76,881) ek pal ke liye flash hote the (HRK bug, 17 Dec).
  ready: boolean;
  loadError: boolean;
  refresh: () => Promise<void>;
  isLive: boolean;
}

const LS_CACHE = "rm-live-cache-v1";

const Ctx = createContext<Store>({
  lang: "en",
  setLang: () => {},
  data: SEED_DATA,
  loading: false,
  ready: false,
  loadError: false,
  refresh: async () => {},
  isLive: IS_LIVE,
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [data, setData] = useState<MasjidData>(SEED_DATA);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const readyRef = useRef(false);

  function markReady() {
    readyRef.current = true;
    setReady(true);
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rm-lang") as Lang | null;
      if (saved === "en" || saved === "hi") setLangState(saved);
    } catch { /* ignore */ }
    // Pichli baar ka live hisaab cache se turant dikhao (purane seed totals
    // ki jagah), phir background me fresh data aa jayega.
    if (IS_LIVE) {
      try {
        const raw = localStorage.getItem(LS_CACHE);
        if (raw) {
          const cached = normalizeData(JSON.parse(raw) as MasjidData);
          if (cached.settings && Array.isArray(cached.donations)) {
            setData(cached);
            markReady();
          }
        }
      } catch { /* ignore */ }
    }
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
      const fresh = await loadData();
      setData(fresh);
      markReady();
      setLoadError(false);
      if (IS_LIVE) {
        try { localStorage.setItem(LS_CACHE, JSON.stringify(fresh)); } catch { /* ignore */ }
      }
    } catch {
      // Live API unreachable: cache wala hisaab dikhta rahe; cache bhi na ho
      // to pages loading/error dikhayenge, galat seed totals nahi.
      if (!readyRef.current) setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Ctx.Provider value={{ lang, setLang: setLangState, data, loading, ready, loadError, refresh, isLive: IS_LIVE }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  return useContext(Ctx);
}

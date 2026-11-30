// Hinglish (Roman Hindi) → Devanagari transliteration for the admin entry
// forms. Uses Google Input Tools (free, no key). If the API is unreachable
// (offline / blocked), the typed text is kept as-is — the feature degrades
// gracefully and never blocks saving an entry.
import { useRef } from "react";

const API = "https://inputtools.google.com/request";

/** Convert one Roman word (e.g. "sallu") to Devanagari ("सल्लू"). */
export async function transliterateWord(word: string): Promise<string> {
  if (!/[a-zA-Z]/.test(word)) return word;
  try {
    const res = await fetch(
      `${API}?text=${encodeURIComponent(word)}&itc=hi-t-i0-und&num=1`,
      { signal: AbortSignal.timeout(4000) },
    );
    const data = await res.json();
    const suggestion = data?.[1]?.[0]?.[1]?.[0];
    return typeof suggestion === "string" && suggestion ? suggestion : word;
  } catch {
    return word;
  }
}

/** Convert every Latin word in a string to Devanagari, keeping spaces and
 *  punctuation exactly as they are. */
export async function transliterateText(text: string): Promise<string> {
  const parts = text.split(/(\s+)/); // keep separators
  const out: string[] = [];
  for (const p of parts) {
    out.push(/[a-zA-Z]/.test(p) ? await transliterateWord(p) : p);
  }
  return out.join("");
}

/**
 * Wire an input/textarea so that, while `enabled`, the word just finished
 * (a space typed right after it) is converted to Devanagari in place, and
 * any Latin words left in the field are converted when it loses focus.
 * Returns the onChange / onBlur handlers to attach to the field.
 */
export function useHinglishField(
  value: string,
  setValue: (v: string) => void,
  enabled: boolean,
) {
  const ref = useRef(value);
  ref.current = value;

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    const prev = ref.current;
    setValue(v);
    if (!enabled) return;
    // A space was just typed at the end → convert the word before it.
    if (v.endsWith(" ") && v.length > prev.length) {
      const m = v.slice(0, -1).match(/([A-Za-z]+)$/);
      if (!m) return;
      const word = m[1];
      const wordStart = v.length - 1 - word.length;
      transliterateWord(word).then((hindi) => {
        if (hindi === word) return;
        const cur = ref.current;
        // Replace the word at its position only if it is still there.
        if (cur.slice(wordStart, wordStart + word.length) === word) {
          setValue(cur.slice(0, wordStart) + hindi + cur.slice(wordStart + word.length));
        }
      });
    }
  };

  const onBlur = () => {
    if (!enabled) return;
    const v = ref.current;
    if (/[a-zA-Z]/.test(v)) {
      transliterateText(v).then((hindi) => {
        if (ref.current === v && hindi !== v) setValue(hindi);
      });
    }
  };

  return { onChange, onBlur };
}

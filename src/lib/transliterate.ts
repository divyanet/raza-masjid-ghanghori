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

// ---- Devanagari → Roman (Hinglish) for display ----
// Rule-based, synchronous, no network. Used when the site language is
// English so a Devanagari entry reads as Hinglish ("सल्लू खान ने दिए" ->
// "sallu khan ne diye"). English text passes through unchanged.

const DEVA_VOWEL: Record<string, string> = {
  "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u",
  "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};
const DEVA_CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  "क्ष": "ksh", "त्र": "tr", "ज्ञ": "gy",
};
// Nukta consonants use casual Hinglish letters (ड़=d, ढ़=dh) to match how HRK types.
const DEVA_NUKTA: Record<string, string> = {
  "ड": "d", "ढ": "dh", "क": "q", "ख": "kh", "ग": "gh", "ज": "z", "फ": "f",
};
const DEVA_MATRA: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u",
  "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
  "ं": "n", "ँ": "n", "ः": "h",
};
const DEVA_HALANT = "्";
const DEVA_NUKTA_CH = "़";
const isDeva = (ch: string | undefined) => !!ch && /[ऀ-ॿ]/.test(ch);

export function toRoman(text: string): string {
  let out = "";
  let i = 0;
  let wordConsCount = 0;
  while (i < text.length) {
    const ch = text[i];
    if (!isDeva(ch)) { out += ch; i++; wordConsCount = 0; continue; }
    if (DEVA_VOWEL[ch]) {
      const v = DEVA_VOWEL[ch];
      const prev = out[out.length - 1];
      // y-glide: ए/ऐ after i or a -> ye: दिए -> diye, गए -> gaye
      // (but हुए -> hue: no glide after u).
      if ((ch === "ए" || ch === "ऐ") && prev && (prev === "i" || prev === "a")) out += "y" + v;
      else out += v;
      i++; continue;
    }
    if (DEVA_CONS[ch]) {
      wordConsCount++;
      let base = DEVA_CONS[ch];
      let j = i + 1;
      if (text[j] === DEVA_NUKTA_CH && DEVA_NUKTA[ch]) { base = DEVA_NUKTA[ch]; j++; }
      const next = text[j];
      if (next === DEVA_HALANT) { out += base; i = j + 1; continue; }
      if (next && DEVA_MATRA[next] !== undefined) { out += base + DEVA_MATRA[next]; i = j + 1; continue; }
      // Inherent 'a': dropped at end of a word (schwa deletion: खान -> khan),
      // and dropped mid-word when the next consonant carries a vowel
      // (लड़की -> ladki, दुकानदार -> dukandar).
      if (!isDeva(next)) { out += base; i = j; continue; }
      if (wordConsCount > 1) {
        let k = j;
        if (text[k + 1] === DEVA_NUKTA_CH && DEVA_NUKTA[text[k]]) { k++; }
        const after = text[k + 1];
        if (after && DEVA_MATRA[after] !== undefined) { out += base; i = j; continue; }
        if (DEVA_VOWEL[text[k]]) { out += base; i = j; continue; }
      }
      out += base + "a"; i = j; continue;
    }
    if (DEVA_MATRA[ch] !== undefined) { out += DEVA_MATRA[ch]; i++; continue; }
    out += ch; i++;
  }
  return out;
}

/**
 * Entry text for display: site language English -> Hinglish (Roman),
 * site language Hindi -> as stored (Devanagari). English text passes
 * through unchanged in both. The Roman output is title-cased so names
 * read naturally ("sallu khan ne diye" -> "Sallu Khan Ne Diye").
 */
export function displayText(text: string, lang: "en" | "hi"): string {
  if (lang !== "en") return text;
  const roman = toRoman(text);
  return roman.replace(/(^|[\s/()\-–—])(\w)/g, (_, p, c) => p + c.toUpperCase());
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

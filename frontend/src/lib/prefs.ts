/**
 * Display preferences of this device. Not health data, so they stay in localStorage and
 * survive signing out. Applied before first paint by PREFS_SCRIPT (app/layout.tsx).
 */
export type Lang = "th" | "en";

export const PREFS_KEY = "glumate.prefs";

export type Prefs = { lang: Lang };

export function parsePrefs(raw: string | null): Prefs {
  let p: Partial<Prefs> = {};
  try {
    p = JSON.parse(raw ?? "{}") ?? {};
  } catch {
    // corrupted: use the defaults
  }
  return { lang: p.lang === "en" ? "en" : "th" };
}

export function readPrefs(): Prefs {
  if (typeof window === "undefined") return parsePrefs(null);
  try {
    return parsePrefs(localStorage.getItem(PREFS_KEY));
  } catch {
    return parsePrefs(null); // storage blocked
  }
}

/** Runs while the HTML is parsed, so screen readers get the right language from the start. */
export const PREFS_SCRIPT = `try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");document.documentElement.lang=p.lang==="en"?"en":"th"}catch(e){}`;

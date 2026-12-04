/**
 * Thai is the source language: t("ข้อความไทย") looks up the English text in en.ts.
 * The language is fixed for the life of the page; changing it reloads (see settings-view.tsx),
 * so plain t() is fine in anything that only renders in the browser.
 * Components that are also rendered on the server must use useT() from components/t.tsx.
 */
import { EN } from "./en";
import { readPrefs } from "./prefs";

export const lang = readPrefs().lang;

type Vars = Record<string, string | number>;

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : text;

/** Always Thai: what the server renders. */
export const thai = (text: string, vars?: Vars) => fill(text, vars);

export const t = (text: string, vars?: Vars) => fill(lang === "en" ? (EN[text] ?? text) : text, vars);

/** The backend answers in Thai; some messages are "<field name><suffix>". */
export function tServer(message: string) {
  if (lang === "th" || EN[message]) return t(message);
  for (const suffix of ["ไม่ถูกต้อง กรุณาตรวจวันที่และปี พ.ศ.", "ไม่ถูกต้อง", "ยาวเกินไป"]) {
    if (message.endsWith(suffix)) {
      return t(`{field}${suffix}`, { field: t(message.slice(0, -suffix.length)) });
    }
  }
  return message;
}

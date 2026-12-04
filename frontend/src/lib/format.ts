import { lang, t } from "./i18n";

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** 0812345678 → 081-234-5678 (formats while typing) */
export function formatPhone(raw: string) {
  const d = onlyDigits(raw).slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

/** 0812345678 → 081-XXX-5678 */
export function maskPhone(phone: string) {
  const d = onlyDigits(phone);
  return `${d.slice(0, 3)}-XXX-${d.slice(6)}`;
}

/** Masks typing into dd/mm/yyyy. */
export function formatDateInput(raw: string) {
  const d = onlyDigits(raw).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/**
 * Parses dd/mm/yyyy into a local Date, or null when incomplete/invalid. Accepts both eras whatever the
 * language: a year from 2400 on can only be Buddhist-era here.
 */
export function parseDateInput(value: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]) - 1;
  const typedYear = Number(m[3]);
  const year = typedYear >= 2400 ? typedYear - 543 : typedYear;
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function ageInYears(dob: Date, now: Date) {
  let age = now.getFullYear() - dob.getFullYear();
  const beforeBirthday =
    now.getMonth() < dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}

export function calcBmi(weightKg: number, heightCm: number) {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** Asian BMI cut-offs */
export function bmiLabel(bmi: number) {
  if (bmi < 18.5) return t("น้ำหนักน้อย");
  if (bmi < 23) return t("ปกติ");
  if (bmi < 25) return t("น้ำหนักเกิน");
  return t("อ้วน");
}

/** English dates use the Gregorian year, Thai ones the Buddhist-era year. */
const LOCALE = lang === "en" ? "en-GB" : "th-TH";
export const YEAR_OFFSET = lang === "en" ? 0 : 543;

const shortDate = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false });

export const formatShortDate = (d: Date) => shortDate.format(d);
export const formatTime = (d: Date) => timeFmt.format(d);

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysBetween(a: Date, b: Date) {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
}

/** "เมื่อวาน 17:05", "วันนี้ 09:12", or "21 พ.ค." */
export function formatRelative(d: Date, now: Date) {
  const diff = daysBetween(d, now);
  if (diff === 0) return `${t("วันนี้")} ${formatTime(d)}`;
  if (diff === 1) return `${t("เมื่อวาน")} ${formatTime(d)}`;
  return formatShortDate(d);
}

/** Local date → "YYYY-MM-DD" (no timezone shift). */
export function toIsoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isIsoDate(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(fromIsoDate(s).getTime());
}

/** "YYYY-MM-DD" → local Date at midnight. */
export function fromIsoDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

const dateWithYear = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" });
const weekdayLong = new Intl.DateTimeFormat(LOCALE, { weekday: "long" });
const monthShort = new Intl.DateTimeFormat(LOCALE, { month: "short" });

/** "23 พ.ค. 2569" */
export const formatDateYear = (d: Date) => dateWithYear.format(d);
/** "พ.ค." */
export const formatMonthShort = (d: Date) => monthShort.format(d);
/** "วันเสาร์ 23 พ.ค. 2569" */
export const formatFullDate = (d: Date) => `${weekdayLong.format(d)} ${dateWithYear.format(d)}`;

/** "8 – 23 พ.ค. 2569", "28 เม.ย. – 13 พ.ค. 2569" */
export function formatDateRange(from: Date, to: Date) {
  const beYear = (d: Date) => d.getFullYear() + YEAR_OFFSET;
  if (from.getFullYear() !== to.getFullYear()) {
    return `${formatDateYear(from)} – ${formatDateYear(to)}`;
  }
  if (from.getMonth() === to.getMonth()) {
    return `${from.getDate()} – ${to.getDate()} ${formatMonthShort(to)} ${beYear(to)}`;
  }
  return `${formatShortDate(from)} – ${formatShortDate(to)} ${beYear(to)}`;
}

/** "วันนี้", "เมื่อวาน", or "29 พ.ย." */
export function formatDayLabel(d: Date, now: Date) {
  const diff = daysBetween(d, now);
  if (diff === 0) return t("วันนี้");
  if (diff === 1) return t("เมื่อวาน");
  return formatShortDate(d);
}

/** Current local time as "HH:mm". */
export function hhmmNow(d = new Date()) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

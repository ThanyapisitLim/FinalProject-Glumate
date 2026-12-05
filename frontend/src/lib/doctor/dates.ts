/** Thai date strings for the dashboard (the dashboard is Thai only for now). */
import { daysBetween, formatShortDate, formatTime } from "../format";

// Intl's Thai "short" weekday is the full name in some ICU builds, so spell them out.
const WEEKDAY_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const weekdayShort = { format: (d: Date) => WEEKDAY_SHORT[d.getDay()] };

/** "อา." */
export const weekdayText = (d: Date) => weekdayShort.format(d);

/** "วันนี้ 09:02", "เมื่อวาน", "21 พ.ค." */
export function whenText(d: Date, now: Date, withTime = true) {
  const diff = daysBetween(d, now);
  if (diff === 0) return withTime ? `วันนี้ ${formatTime(d)}` : "วันนี้";
  if (diff === 1) return "เมื่อวาน";
  return formatShortDate(d);
}

/** "14:30 น." */
export const clockText = (d: Date) => `${formatTime(d)} น.`;

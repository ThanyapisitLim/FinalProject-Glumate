/**
 * The encouragement card on home: one of four messages, picked from the patient's own readings.
 *
 * Looks at the last 7 days (today included) and the 7 before them.
 *   record — ชวนบันทึก: nothing recorded yet, fewer than 4 readings, or < 60% of ≥ 6 due meals recorded
 *   great  — ยอดเยี่ยม: today every meal recorded and in range, or ≥ 80% in range
 *   good   — ทำได้ดี:   ≥ 60% in range, or ≥ 15 points better than the 7 days before
 *   care   — ดูแลกันนะ: the latest reading low or ≥ 2 lows, or < 60% in range
 * Checked in this order: never recorded → record; low → care (safety beats praise); today all in range → great;
 * too little recorded → record (the values can't be judged yet); then great, good, care by % in range.
 * A streak of fully recorded days (≥ 2) is shown with any message.
 */
import { addDays, toIsoDate } from "./format";
import { glucoseStatus, MEALS, type Meal } from "./glucose";
import type { Logbook } from "./logbook";
import { scheduledTestType, slotState } from "./schedule";

export const WINDOW_DAYS = 7;
const MIN_READINGS = 4;
const CATCH_UP_MIN_DUE = 6;
const CATCH_UP_BELOW = 0.6;
const EXCELLENT_PCT = 80;
const GOOD_PCT = 60;
const IMPROVED_BY = 15;
/** A meal "tends to run high" with at least this many highs, and at least half its readings high. */
const MEAL_HIGH_MIN = 2;

export type EncouragementKind = "record" | "great" | "good" | "care";

export type Encouragement = {
  kind: EncouragementKind;
  /** why, for the wording: within "care", a low reading; within "great", today in range; within "good", improved */
  low: boolean;
  todayInRange: boolean;
  improved: boolean;
  /** readings in the last 7 days */
  count: number;
  inRange: number;
  /** % of those in range; null with no readings */
  pct: number | null;
  /** same, for the 7 days before */
  prevPct: number | null;
  /** slots whose time has passed in the last 7 days (recorded or forgotten) */
  due: number;
  recorded: number;
  /** days in a row with every meal recorded, up to today (or yesterday while today is still open) */
  streak: number;
  /** meal that tends to be above range, for a tip */
  highMeal: Meal | null;
};

const pctOf = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null);

export function encouragement(book: Logbook, now: Date): Encouragement | null {
  const today = toIsoDate(now);
  if (!scheduledTestType(today, book)) return null;

  const dayAt = (back: number) => toIsoDate(addDays(now, -back));
  const from = dayAt(WINDOW_DAYS - 1);
  const prevFrom = dayAt(WINDOW_DAYS * 2 - 1);

  const status = (r: Logbook["readings"][number]) => glucoseStatus(r.value, book.thresholds[r.testType]);
  const week = book.readings.filter((r) => r.date >= from && r.date <= today);
  const prev = book.readings.filter((r) => r.date >= prevFrom && r.date < from);
  const inRange = week.filter((r) => status(r) === "ok").length;
  const pct = pctOf(inRange, week.length);
  const prevPct = prev.length >= MIN_READINGS ? pctOf(prev.filter((r) => status(r) === "ok").length, prev.length) : null;

  // Recording: what was due vs. what got recorded, and the streak of complete days.
  let due = 0;
  let recorded = 0;
  let streak = 0;
  let streakOpen = true;
  let todayComplete = false;
  for (let back = 0; ; back++) {
    const date = dayAt(back);
    const testType = scheduledTestType(date, book);
    if (!testType) break;
    const states = MEALS.map((meal) => slotState(book, { date, meal, testType, now }).kind);
    const complete = states.every((k) => k === "reading");
    if (back < WINDOW_DAYS) {
      due += states.filter((k) => k === "reading" || k === "missed").length;
      recorded += states.filter((k) => k === "reading").length;
    }
    if (back === 0) todayComplete = complete;
    // Today only breaks the streak once something was actually forgotten.
    if (streakOpen) {
      if (complete) streak++;
      else if (back > 0 || states.includes("missed")) streakOpen = false;
    }
    if (!streakOpen && back >= WINDOW_DAYS) break;
  }

  let highMeal: Meal | null = null;
  let mostHighs = 0;
  for (const meal of MEALS) {
    const ofMeal = week.filter((r) => r.meal === meal);
    const highs = ofMeal.filter((r) => status(r) === "high").length;
    if (highs >= MEAL_HIGH_MIN && highs * 2 >= ofMeal.length && highs > mostHighs) {
      highMeal = meal;
      mostHighs = highs;
    }
  }

  const latest = week.toSorted((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))[0];
  const lows = week.filter((r) => status(r) === "low").length;
  const todays = week.filter((r) => r.date === today);

  const low = (!!latest && status(latest) === "low") || lows >= 2;
  const todayInRange = todayComplete && todays.every((r) => status(r) === "ok");
  const improved = prevPct !== null && pct !== null && pct - prevPct >= IMPROVED_BY;
  const thin = week.length < MIN_READINGS || (due >= CATCH_UP_MIN_DUE && recorded < due * CATCH_UP_BELOW);

  const kind: EncouragementKind =
    book.readings.length === 0
      ? "record"
      : low
        ? "care"
        : todayInRange
          ? "great"
          : thin
            ? "record"
            : pct! >= EXCELLENT_PCT
              ? "great"
              : pct! >= GOOD_PCT || improved
                ? "good"
                : "care";

  return { kind, low, todayInRange, improved, count: week.length, inRange, pct, prevPct, due, recorded, streak, highMeal };
}

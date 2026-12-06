/**
 * Test schedule + slot status rules (handoff §6).
 * One test type per day, three meals, rotating as the patient's test plan says (pre → 1h → 2h by default,
 * from the day after diagnosis).
 * TODO: meal times should be configurable per patient.
 */
import { daysBetween, fromIsoDate } from "./format";
import { glucoseStatus, type GlucoseStatus, type Meal, type TestType } from "./glucose";
import { findReading, type Logbook, type Reading } from "./logbook";

export const MEAL_TIMES: Record<Meal, string> = { breakfast: "08:00", lunch: "12:00", dinner: "17:00" };

/** Minutes after the meal at which each test type is due. */
export const TEST_OFFSET_MIN: Record<TestType, number> = { pre: 0, pp1h: 60, pp2h: 120 };

/** A slot turns into "ลืมกรอก" this long after its due time. */
export const MISSED_AFTER_MS = 60 * 60 * 1000;

/** First day of the patient's first plan, or null when there is none. */
export const planStart = (book: Logbook) => book.plans[0]?.effectiveFrom ?? null;

/** Which test type is scheduled on `date` ("YYYY-MM-DD"); null before the plan starts. */
export function scheduledTestType(date: string, book: Logbook): TestType | null {
  const plan = book.plans.findLast((p) => p.effectiveFrom <= date);
  if (!plan) return null;
  const n = daysBetween(fromIsoDate(plan.effectiveFrom), fromIsoDate(date));
  return plan.rotation[n % plan.rotation.length];
}

/** "HH:mm" when a given meal/test is due. */
export function dueTime(meal: Meal, testType: TestType) {
  const [h, m] = MEAL_TIMES[meal].split(":").map(Number);
  const total = h * 60 + m + TEST_OFFSET_MIN[testType];
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function dueAt(date: string, meal: Meal, testType: TestType) {
  const d = fromIsoDate(date);
  const [h, m] = dueTime(meal, testType).split(":").map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
}

export type SlotState =
  | { kind: "reading"; reading: Reading; status: GlucoseStatus }
  /** scheduled, past its due time + grace, nothing recorded */
  | { kind: "missed" }
  /** scheduled, due now (within the grace period) */
  | { kind: "due"; time: string }
  /** scheduled, not yet due */
  | { kind: "pending"; time: string }
  /** scheduled and past, but from before the patient registered: can be filled in, never "missed" */
  | { kind: "open" }
  /** not part of that day's plan */
  | { kind: "none" };

export function slotState(
  book: Logbook,
  { date, meal, testType, now }: { date: string; meal: Meal; testType: TestType; now: Date },
): SlotState {
  const reading = findReading(book, date, meal, testType);
  if (reading) {
    return { kind: "reading", reading, status: glucoseStatus(reading.value, book.thresholds[testType]) };
  }
  if (testType !== scheduledTestType(date, book)) return { kind: "none" };
  const due = dueAt(date, meal, testType).getTime();
  if (now.getTime() >= due + MISSED_AFTER_MS) {
    const beforeRegistered = book.registeredAt !== null && due < new Date(book.registeredAt).getTime();
    return { kind: beforeRegistered ? "open" : "missed" };
  }
  if (now.getTime() >= due) return { kind: "due", time: dueTime(meal, testType) };
  return { kind: "pending", time: dueTime(meal, testType) };
}

/**
 * Today's slot can be recorded from this long before its usual test time (people often eat earlier than the
 * usual meal time). Also how close to the test time "now" is a sensible default for the measured time.
 */
export const RECORD_WINDOW_MIN = 180;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const fromMinutes = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** "HH:mm" from which today's slot can be recorded. */
export const recordOpensAt = (meal: Meal, testType: TestType) =>
  fromMinutes(Math.max(0, toMinutes(dueTime(meal, testType)) - RECORD_WINDOW_MIN));

/** True when it's still too early today to record this slot. */
export function tooEarlyToRecord(meal: Meal, testType: TestType, now: Date) {
  return now.getHours() * 60 + now.getMinutes() < toMinutes(recordOpensAt(meal, testType));
}

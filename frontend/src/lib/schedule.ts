/**
 * Test schedule + slot status rules (handoff §6).
 * One test type per day, three meals, rotating pre → 1h → 2h.
 * TODO: the rotation and meal times should come from the doctor-defined TestSchedule.
 */
import type { Reading } from "./db";
import { daysBetween, fromIsoDate } from "./format";
import {
  DEFAULT_THRESHOLDS,
  glucoseStatus,
  type GlucoseStatus,
  type Meal,
  type TestType,
} from "./glucose";

export const MEAL_TIMES: Record<Meal, string> = { breakfast: "07:00", lunch: "12:00", dinner: "17:30" };

/** Minutes after the meal at which each test type is due. */
export const TEST_OFFSET_MIN: Record<TestType, number> = { pre: 0, pp1h: 60, pp2h: 120 };

const ROTATION: TestType[] = ["pre", "pp1h", "pp2h"];

/** A slot turns into "ลืมกรอก" this long after its due time. */
export const MISSED_AFTER_MS = 60 * 60 * 1000;

/** Which test type is scheduled on `date` ("YYYY-MM-DD"). */
export function scheduledTestType(date: string, scheduleStart: string): TestType {
  const n = daysBetween(fromIsoDate(scheduleStart), fromIsoDate(date));
  return ROTATION[((n % 3) + 3) % 3];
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
  /** not part of that day's plan */
  | { kind: "none" };

export function slotState(args: {
  date: string;
  meal: Meal;
  testType: TestType;
  scheduledType: TestType;
  reading: Reading | undefined;
  now: Date;
}): SlotState {
  const { date, meal, testType, scheduledType, reading, now } = args;
  if (reading) {
    return {
      kind: "reading",
      reading,
      status: glucoseStatus(reading.value, DEFAULT_THRESHOLDS[testType]),
    };
  }
  if (testType !== scheduledType) return { kind: "none" };
  const due = dueAt(date, meal, testType).getTime();
  if (now.getTime() >= due + MISSED_AFTER_MS) return { kind: "missed" };
  if (now.getTime() >= due) return { kind: "due", time: dueTime(meal, testType) };
  return { kind: "pending", time: dueTime(meal, testType) };
}

/** Numbers the dashboard shows, worked out from a patient's plan, readings, prescriptions and messages. */
import { addDays, daysBetween, fromIsoDate, toIsoDate } from "../format";
import { glucoseStatus, type GlucoseStatus, type Meal, type TestType, type Threshold } from "../glucose";
import type { DiabetesType } from "../patient";
import type { DoctorPatient, DoctorPlan, DoctorPrescription, DoctorReading, RxItem } from "./data";

export const TEST_TYPES: TestType[] = ["pre", "pp1h", "pp2h"];
export const MEALS: Meal[] = ["breakfast", "lunch", "dinner"];

export const MEAL_LABEL: Record<Meal, string> = { breakfast: "เช้า", lunch: "กลางวัน", dinner: "เย็น" };
export const TYPE_LABEL: Record<TestType, string> = {
  pre: "ก่อนอาหาร",
  pp1h: "หลังอาหาร 1 ชม.",
  pp2h: "หลังอาหาร 2 ชม.",
};
export const TYPE_LABEL_LONG: Record<TestType, string> = {
  pre: "ก่อนรับประทานอาหาร",
  pp1h: "หลังอาหาร 1 ชม.",
  pp2h: "หลังอาหาร 2 ชม.",
};

export const DIABETES_CHIP: Record<DiabetesType, { label: string; className: string }> = {
  gdm_a1: { label: "GDM A1", className: "bg-ok-bg text-ok" },
  gdm_a2: { label: "GDM A2", className: "bg-tint-3 text-accent" },
  type1: { label: "DM type 1", className: "bg-pre-bg text-pre" },
  type2: { label: "DM type 2", className: "bg-low-bg text-low" },
};

/** Minutes after the meal at which each test type is due. */
const OFFSET_MIN: Record<TestType, number> = { pre: 0, pp1h: 60, pp2h: 120 };
/** A slot turns into "ลืมกรอก" this long after its due time. */
const MISSED_AFTER_MIN = 60;

export const fullName = (p: Pick<DoctorPatient, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`;
export const initialOf = (p: Pick<DoctorPatient, "firstName">) => p.firstName.slice(0, 1);

export function gestationalAge(p: DoctorPatient, now: Date) {
  const total = 280 - daysBetween(now, fromIsoDate(p.edd));
  return { weeks: Math.floor(total / 7), days: total % 7 };
}

export const gaText = (p: DoctorPatient, now: Date) => {
  const ga = gestationalAge(p, now);
  return `${ga.weeks}+${ga.days}`;
};

export const planOn = (p: DoctorPatient, date: string): DoctorPlan | null =>
  p.plans.findLast((x) => x.effectiveFrom <= date) ?? null;

/** The plan in force today, or the first one when it hasn't started yet. */
export const currentPlan = (p: DoctorPatient, now: Date): DoctorPlan =>
  planOn(p, toIsoDate(now)) ?? p.plans[0];

export function scheduledTypesFor(plan: DoctorPlan | null, date: string): TestType[] {
  if (!plan || date < plan.effectiveFrom) return [];
  if (plan.mode === "all") return TEST_TYPES;
  const n = daysBetween(fromIsoDate(plan.effectiveFrom), fromIsoDate(date));
  return [plan.rotation[n % plan.rotation.length]];
}

export const scheduledTypes = (p: DoctorPatient, date: string) => scheduledTypesFor(planOn(p, date), date);

function addMinutes(hhmm: string, minutes: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export const dueTime = (plan: DoctorPlan, meal: Meal, type: TestType) =>
  addMinutes(plan.mealTimes[meal], OFFSET_MIN[type]);

export function thresholdOn(p: DoctorPatient, date: string, type: TestType): Threshold {
  return (planOn(p, date) ?? p.plans[0]).thresholds[type];
}

export const readingStatus = (p: DoctorPatient, r: DoctorReading): GlucoseStatus =>
  glucoseStatus(r.value, thresholdOn(p, r.date, r.testType));

export const thresholdText = (t: Threshold) => (t.maxInclusive ? `${t.min}–${t.max}` : `< ${t.max}`);
export const thresholdWords = (t: Threshold) => (t.maxInclusive ? `${t.min}–${t.max}` : `น้อยกว่า ${t.max}`);

export type Slot =
  | { kind: "reading"; reading: DoctorReading; status: GlucoseStatus }
  | { kind: "missed" }
  | { kind: "pending"; time: string }
  | { kind: "none" };

export function slotState(p: DoctorPatient, date: string, meal: Meal, type: TestType, now: Date): Slot {
  const reading = p.readings.find((r) => r.date === date && r.meal === meal && r.testType === type);
  if (reading) return { kind: "reading", reading, status: readingStatus(p, reading) };
  const plan = planOn(p, date);
  if (!plan || !scheduledTypesFor(plan, date).includes(type)) return { kind: "none" };
  const time = dueTime(plan, meal, type);
  const [h, m] = time.split(":").map(Number);
  const d = fromIsoDate(date);
  const due = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m + MISSED_AFTER_MIN);
  return now >= due ? { kind: "missed" } : { kind: "pending", time };
}

export function lastReadingDate(p: DoctorPatient): string | null {
  return p.readings.reduce<string | null>((a, r) => (a === null || r.date > a ? r.date : a), null);
}

export type Stats = { avg: number | null; inRangePct: number | null; count: number };

/** Readings of one type from `fromIso` to `toIso` (inclusive). */
export function statsBetween(p: DoctorPatient, type: TestType, fromIso: string, toIso: string): Stats {
  const rs = p.readings.filter((r) => r.testType === type && r.date >= fromIso && r.date <= toIso);
  if (!rs.length) return { avg: null, inRangePct: null, count: 0 };
  const ok = rs.filter((r) => readingStatus(p, r) === "ok").length;
  return {
    avg: Math.round(rs.reduce((s, r) => s + r.value, 0) / rs.length),
    inRangePct: Math.round((ok / rs.length) * 100),
    count: rs.length,
  };
}

/** 7 days ending `weeksAgo` weeks before today. */
export function weekStats(p: DoctorPatient, type: TestType, now: Date, weeksAgo = 0) {
  const end = addDays(now, -7 * weeksAgo);
  return statsBetween(p, type, toIsoDate(addDays(end, -6)), toIsoDate(end));
}

export const unreadCount = (p: DoctorPatient) =>
  p.messages.filter((m) => m.sender === "patient" && !m.readAt).length;

/** "Humulin N 10u ก่อนนอน · Actrapid 4u-6u-6u ก่อนอาหาร" */
export function regimenText(items: RxItem[]) {
  if (!items.length) return null;
  const byInsulin = new Map<string, RxItem[]>();
  for (const i of items) byInsulin.set(i.insulin, [...(byInsulin.get(i.insulin) ?? []), i]);
  return [...byInsulin.entries()]
    .map(([name, rows]) => {
      const when = rows.map((r) => r.injectTime.replace(/\s*\d{1,2}:\d{2}$/, ""));
      if (rows.length === 1) return `${name} ${rows[0].doseUnits}u ${when[0]}`;
      const sameDose = rows.every((r) => r.doseUnits === rows[0].doseUnits);
      const common = when.every((w) => w.startsWith("ก่อนอาหาร")) ? "ก่อนอาหาร" : when.join("/");
      return sameDose
        ? `${name} ${rows[0].doseUnits}u ${common} ${rows.length} มื้อ`
        : `${name} ${rows.map((r) => `${r.doseUnits}u`).join("-")} ${common}`;
    })
    .join(" · ");
}

/** "NPH 10u · RI 4u" */
export function regimenShort(items: RxItem[]) {
  if (!items.length) return "คุมอาหาร";
  return items.map((i) => `${i.kind.split(" · ")[0].replace("Regular insulin", "RI")} ${i.doseUnits}u`).join(" · ");
}

export type ItemChange = { kind: "same" } | { kind: "changed"; from: number } | { kind: "new" };

const itemKey = (i: RxItem) => `${i.insulin}|${i.injectTime}`;

/** How each item of `rx` differs from the prescription before it. */
export function itemChanges(rx: DoctorPrescription, previous: DoctorPrescription | undefined) {
  const before = new Map((previous?.items ?? []).map((i) => [itemKey(i), i]));
  const changes = rx.items.map((i): ItemChange => {
    const old = before.get(itemKey(i));
    if (!old) return { kind: "new" };
    return old.doseUnits === i.doseUnits ? { kind: "same" } : { kind: "changed", from: old.doseUnits };
  });
  const now = new Set(rx.items.map(itemKey));
  const stopped = (previous?.items ?? []).filter((i) => !now.has(itemKey(i)));
  return { changes, stopped };
}

/** "ก่อนอาหารกลางวัน", "หลังอาหารเช้า 1 ชม." */
export function slotText(type: TestType, meal: Meal) {
  if (type === "pre") return `ก่อนอาหาร${MEAL_LABEL[meal]}`;
  return `หลังอาหาร${MEAL_LABEL[meal]} ${type === "pp1h" ? 1 : 2} ชม.`;
}

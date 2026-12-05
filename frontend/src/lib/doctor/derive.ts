/** Numbers and labels the dashboard shows, worked out from the patient's data. */
import { addDays, ageInYears, calcBmi, daysBetween, fromIsoDate, toIsoDate } from "../format";
import { glucoseStatus, type GlucoseStatus, type Meal, type TestType, type Threshold } from "../glucose";
import type { Reading } from "../logbook";
import type { DiabetesType } from "../patient";
import { prescriptionChanges, type RxChange as SharedRxChange } from "../prescription-changes";
import type { DoctorPatient, DoctorPrescription, RxItem } from "./data";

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

type Named = { firstName: string | null; lastName: string | null; hn: string };

/** "นภัส ใจงาม"; patients who haven't registered only have an HN. */
export const fullName = (p: Named) => [p.firstName, p.lastName].filter(Boolean).join(" ") || `HN ${p.hn}`;
export const initialOf = (p: Named) => (p.firstName ?? p.lastName ?? "?").slice(0, 1);

/** Weeks + days today, from the EDD (280 days). null without an EDD. */
export function gestationalAge(edd: string | null, now: Date) {
  if (!edd) return null;
  const total = 280 - daysBetween(now, fromIsoDate(edd));
  if (total < 0 || total > 44 * 7) return null;
  return { weeks: Math.floor(total / 7), days: total % 7 };
}

/** "30+2" or null */
export const gaText = (edd: string | null, now: Date) => {
  const ga = gestationalAge(edd, now);
  return ga ? `${ga.weeks}+${ga.days}` : null;
};

export const ageOf = (p: DoctorPatient, now: Date) => (p.birthDate ? ageInYears(fromIsoDate(p.birthDate), now) : null);
export const bmiOf = (p: DoctorPatient) =>
  p.prepregWeightKg && p.heightCm ? calcBmi(p.prepregWeightKg, p.heightCm) : null;

export const readingStatus = (p: DoctorPatient, r: Reading): GlucoseStatus =>
  glucoseStatus(r.value, p.thresholds[r.testType]);

export const thresholdText = (t: Threshold) => (t.maxInclusive ? `${t.min}–${t.max}` : `< ${t.max}`);
export const thresholdWords = (t: Threshold) => (t.maxInclusive ? `${t.min}–${t.max}` : `น้อยกว่า ${t.max}`);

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

/** The 7 days up to today. */
export function weekStats(p: DoctorPatient, type: TestType, now: Date) {
  return statsBetween(p, type, toIsoDate(addDays(now, -6)), toIsoDate(now));
}

export const unreadCount = (p: DoctorPatient) =>
  p.messages.filter((m) => m.sender === "patient" && !m.readAt).length;

/** "NPH 10u · RI 4u · NovoRapid 6u": the usual short name for NPH and regular insulin, the brand otherwise. */
export function regimenShort(items: RxItem[]) {
  if (!items.length) return "คุมอาหาร";
  const short = (i: RxItem) =>
    i.kind.startsWith("NPH") ? "NPH" : i.kind.startsWith("Regular insulin") ? "RI" : i.insulin;
  return items.map((i) => `${short(i)} ${i.doseUnits}u`).join(" · ");
}

export type RxChange = SharedRxChange<RxItem>;

/** Each insulin with what changed since the prescription before (lib/prescription-changes.ts). */
export const rxChanges = (rx: DoctorPrescription, previous: DoctorPrescription | undefined): RxChange[] =>
  prescriptionChanges(rx.items, previous?.items);

/** The prescription sent before `rx` (prescriptions are newest first). */
export function previousOf(list: DoctorPrescription[], rx: DoctorPrescription) {
  const i = list.findIndex((x) => x.id === rx.id);
  return i >= 0 ? list[i + 1] : undefined;
}

/** "ก่อนอาหารกลางวัน", "หลังอาหารเช้า 1 ชม." */
export function slotText(type: TestType, meal: Meal) {
  if (type === "pre") return `ก่อนอาหาร${MEAL_LABEL[meal]}`;
  return `หลังอาหาร${MEAL_LABEL[meal]} ${type === "pp1h" ? 1 : 2} ชม.`;
}

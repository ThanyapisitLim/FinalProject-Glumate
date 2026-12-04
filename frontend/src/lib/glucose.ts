import { t } from "./i18n";

export type TestType = "pre" | "pp1h" | "pp2h";
export type Meal = "breakfast" | "lunch" | "dinner";
export type GlucoseStatus = "ok" | "high" | "low";

export const MEALS: Meal[] = ["breakfast", "lunch", "dinner"];

export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: t("เช้า"),
  lunch: t("กลางวัน"),
  dinner: t("เย็น"),
};

export const TEST_TYPE_LABEL: Record<TestType, string> = {
  pre: t("ก่อนอาหาร"),
  pp1h: t("หลังอาหาร 1 ชม."),
  pp2h: t("หลังอาหาร 2 ชม."),
};

export type Threshold = { min: number; max: number; maxInclusive: boolean };

export function thresholdLabel(t: Threshold) {
  return t.maxInclusive ? `${t.min}–${t.max}` : `< ${t.max}`;
}

export function glucoseStatus(value: number, t: Threshold): GlucoseStatus {
  if (value < t.min) return "low";
  if (t.maxInclusive ? value > t.max : value >= t.max) return "high";
  return "ok";
}

/** Chip colours for each test-type group (handoff §2). */
export const TEST_TYPE_CHIP: Record<TestType, string> = {
  pre: "bg-pre-bg text-pre",
  pp1h: "bg-pp1-bg text-pp1",
  pp2h: "bg-pp2-bg text-pp2",
};

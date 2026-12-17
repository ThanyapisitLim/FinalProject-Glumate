import { daysBetween } from "./format";
import { t } from "./i18n";

export const DIABETES_TYPES = [
  { value: "gdm_a1", label: t("GDM A1 · คุมด้วยอาหาร") },
  { value: "gdm_a2", label: t("GDM A2 · ใช้ยาร่วมด้วย") },
  { value: "type1", label: t("เบาหวานชนิดที่ 1 (เป็นก่อนตั้งครรภ์)") },
  { value: "type2", label: t("เบาหวานชนิดที่ 2 (เป็นก่อนตั้งครรภ์)") },
] as const;

export const COMORBIDITIES = [
  { value: "hypertension", label: t("ความดันโลหิตสูง") },
  { value: "thyroid", label: t("โรคไทรอยด์") },
  { value: "dyslipidemia", label: t("ไขมันในเลือดสูง") },
  { value: "pcos", label: "PCOS" },
  { value: "other", label: t("อื่น ๆ") },
] as const;

export const TREATMENT_PLANS = [
  { value: "diet", label: t("ควบคุมอาหาร") },
  { value: "exercise", label: t("ออกกำลังกาย") },
  { value: "insulin", label: t("ฉีดอินซูลิน") },
  { value: "metformin", label: t("ยาเม็ด Metformin") },
] as const;

export type DiabetesType = (typeof DIABETES_TYPES)[number]["value"];
export type Comorbidity = (typeof COMORBIDITIES)[number]["value"];
export type TreatmentPlan = (typeof TREATMENT_PLANS)[number]["value"];

/** Mirrors the draft `Patient` model in glumate-handoff.md §7. Every field except HN is optional. */
export type Patient = {
  hn: string;
  firstName: string;
  lastName: string;
  /** dd/mm/yyyy (B.E.) */
  dob: string;
  prepregWeightKg: string;
  heightCm: string;
  gaWeeks: string;
  gaDays: string;
  /** When gaWeeks/gaDays were entered, so gestational age can advance day by day. */
  gaRecordedAt: string | null;
  /** dd/mm/yyyy (B.E.) */
  edd: string;
  diabetesType: DiabetesType | null;
  /** dd/mm/yyyy (B.E.) */
  diagnosedAt: string;
  comorbidities: Comorbidity[];
  /** What "other" is, typed by the patient */
  comorbidityOther: string;
  drugAllergies: string;
  treatmentPlans: TreatmentPlan[];
  consentAt: string | null;
};

/** Comorbidity labels, with what the patient typed for "other" (e.g. "อื่น ๆ: หอบหืด"). */
export function comorbidityLabels(values: readonly string[], other: string | null) {
  return values.map((v) => {
    const label = COMORBIDITIES.find((o) => o.value === v)?.label ?? v;
    return v === "other" && other ? `${label}: ${other}` : label;
  });
}

/** Current gestational age, advanced from when it was recorded. */
export function currentGestationalAge(
  p: Pick<Patient, "gaWeeks" | "gaDays" | "gaRecordedAt">,
  now: Date,
) {
  if (p.gaWeeks === "" || !p.gaRecordedAt) return null;
  const base = Number(p.gaWeeks) * 7 + Number(p.gaDays || 0);
  const total = base + Math.max(0, daysBetween(new Date(p.gaRecordedAt), now));
  return { weeks: Math.floor(total / 7), days: total % 7 };
}

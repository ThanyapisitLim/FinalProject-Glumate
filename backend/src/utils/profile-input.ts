import type { ProfileInput } from "../model/patient.js";
import { HttpError } from "./http-error.js";

// ค่าเดียวกับ frontend/src/lib/patient.ts
const DIABETES_TYPES = ["gdm_a1", "gdm_a2", "type1", "type2"];
const COMORBIDITIES = ["hypertension", "thyroid", "dyslipidemia", "pcos", "other"];
const TREATMENT_PLANS = ["diet", "exercise", "insulin", "metformin"];

const invalid = (label: string) => new HttpError(400, `${label}ไม่ถูกต้อง`);
const isBlank = (v: unknown) => v === undefined || v === null || v === "";

function text(v: unknown, label: string, max: number) {
  if (isBlank(v)) return null;
  if (typeof v !== "string" || v.length > max) throw invalid(label);
  return v.trim() || null;
}

/** วันนี้ (เวลาไทย) บวก/ลบจำนวนวัน เป็น "YYYY-MM-DD" */
const bangkokDate = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

function date(v: unknown, label: string, min: string, max: string) {
  if (isBlank(v)) return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw invalid(label);
  const d = new Date(`${v}T00:00:00Z`);
  // เทียบกลับเพื่อกันวันที่ไม่มีจริง เช่น 2026-02-30
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw invalid(label);
  if (v < min || v > max) throw new HttpError(400, `${label}ไม่ถูกต้อง กรุณาตรวจวันที่และปี พ.ศ.`);
  return v;
}

function measure(v: unknown, label: string) {
  if (isBlank(v)) return null;
  // ต่ำกว่า 0.01 จะถูก numeric(5,2) ปัดเป็น 0
  if (typeof v !== "number" || !(v >= 0.01 && v < 999.99)) throw invalid(label);
  return v;
}

function choices(v: unknown, allowed: string[], label: string) {
  if (isBlank(v)) return [];
  if (!Array.isArray(v) || !v.every((x) => allowed.includes(x))) throw invalid(label);
  return [...new Set(v as string[])];
}

export function parseProfileInput(body: unknown): ProfileInput {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.consent !== true) throw new HttpError(400, "กรุณายินยอมให้ทีมแพทย์ดูข้อมูลก่อนบันทึก");
  if (!isBlank(b.diabetesType) && !DIABETES_TYPES.includes(b.diabetesType as string)) {
    throw invalid("ประเภทของเบาหวาน");
  }
  return {
    firstName: text(b.firstName, "ชื่อ", 100),
    lastName: text(b.lastName, "นามสกุล", 100),
    birthDate: date(b.birthDate, "วันเดือนปีเกิด", "1900-01-01", bangkokDate()),
    prepregWeightKg: measure(b.prepregWeightKg, "น้ำหนัก"),
    heightCm: measure(b.heightCm, "ส่วนสูง"),
    // ตั้งครรภ์ 280 วัน เผื่อ 1 สัปดาห์ · ย้อนหลังได้ 1 ปีเพื่อให้แก้โปรไฟล์หลังคลอดได้
    edd: date(b.edd, "กำหนดคลอด", bangkokDate(-365), bangkokDate(287)),
    diabetesType: isBlank(b.diabetesType) ? null : (b.diabetesType as string),
    diagnosedAt: date(b.diagnosedAt, "วันที่วินิจฉัย", "1900-01-01", bangkokDate()),
    comorbidities: choices(b.comorbidities, COMORBIDITIES, "โรคร่วม"),
    drugAllergies: text(b.drugAllergies, "ประวัติการแพ้ยา", 2000),
    treatmentPlans: choices(b.treatmentPlans, TREATMENT_PLANS, "แผนการรักษา"),
  };
}

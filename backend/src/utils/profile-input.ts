import type { ProfileInput } from "../model/patient.js";
import { bangkokDate, isCalendarDate } from "./dates.js";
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

function date(v: unknown, label: string, min: string, max: string) {
  if (isBlank(v)) return null;
  if (!isCalendarDate(v)) throw invalid(label);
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
  if (isBlank(b.diabetesType)) throw new HttpError(400, "กรุณาเลือกประเภทของเบาหวาน");
  if (!DIABETES_TYPES.includes(b.diabetesType as string)) throw invalid("ประเภทของเบาหวาน");
  const comorbidities = choices(b.comorbidities, COMORBIDITIES, "โรคร่วม");
  // เก็บเฉพาะเมื่อเลือก "อื่น ๆ" และต้องระบุว่าเป็นโรคอะไร
  const comorbidityOther = comorbidities.includes("other") ? text(b.comorbidityOther, "โรคร่วมอื่น ๆ", 200) : null;
  if (comorbidities.includes("other") && !comorbidityOther) {
    throw new HttpError(400, "กรุณาระบุโรคร่วมอื่น ๆ");
  }
  if (!isBlank(b.futureResearchConsent) && typeof b.futureResearchConsent !== "boolean") {
    throw invalid("การยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต");
  }
  return {
    firstName: text(b.firstName, "ชื่อ", 100),
    lastName: text(b.lastName, "นามสกุล", 100),
    birthDate: date(b.birthDate, "วันเดือนปีเกิด", "1900-01-01", bangkokDate()),
    prepregWeightKg: measure(b.prepregWeightKg, "น้ำหนัก"),
    heightCm: measure(b.heightCm, "ส่วนสูง"),
    // ตั้งครรภ์ 280 วัน เผื่อ 1 สัปดาห์ · ย้อนหลังได้ 1 ปีเพื่อให้แก้โปรไฟล์หลังคลอดได้
    edd: date(b.edd, "กำหนดคลอด", bangkokDate(-365), bangkokDate(287)),
    diabetesType: b.diabetesType as string,
    diagnosedAt: date(b.diagnosedAt, "วันที่วินิจฉัย", "1900-01-01", bangkokDate()),
    comorbidities,
    comorbidityOther,
    drugAllergies: text(b.drugAllergies, "ประวัติการแพ้ยา", 2000),
    treatmentPlans: choices(b.treatmentPlans, TREATMENT_PLANS, "แผนการรักษา"),
    futureResearchConsent: isBlank(b.futureResearchConsent) ? null : (b.futureResearchConsent as boolean),
  };
}

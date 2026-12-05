import type { PrescriptionInput, PrescriptionItemInput } from "../model/doctor-patient.js";
import { bangkokDate, isCalendarDate } from "./dates.js";
import { HttpError } from "./http-error.js";

const MAX_ITEMS = 10;
const NOTE_MAX = 300; // ตรงกับ maxLength ใน frontend new-rx-form.tsx

const invalid = (label: string) => new HttpError(400, `${label}ไม่ถูกต้อง`);

function text(v: unknown, label: string, max: number, required = false) {
  if (v === undefined || v === null || v === "") {
    if (required) throw invalid(label);
    return null;
  }
  if (typeof v !== "string" || v.length > max) throw invalid(label);
  const s = v.trim();
  if (required && !s) throw invalid(label);
  return s || null;
}

/** "ก่อนนอน 21:00" → label "ก่อนนอน" + เวลา "21:00" (เก็บแยกคอลัมน์ inject_time_label / inject_time) */
function injectTime(v: unknown): Pick<PrescriptionItemInput, "injectTimeLabel" | "injectTime"> {
  const s = text(v, "เวลาฉีด", 100, true) as string;
  const m = /^(.*?)\s*([01]?\d|2[0-3]):([0-5]\d)$/.exec(s);
  if (!m) return { injectTimeLabel: s, injectTime: null };
  const label = m[1].trim();
  if (!label) throw invalid("เวลาฉีด");
  return { injectTimeLabel: label, injectTime: `${m[2].padStart(2, "0")}:${m[3]}` };
}

function item(v: unknown): PrescriptionItemInput {
  const b = (v ?? {}) as Record<string, unknown>;
  const dose = b.doseUnits;
  // numeric(5,1): ไม่เกิน 9999.9 · หน้าจอรับ 1–200 ยูนิต
  if (typeof dose !== "number" || !Number.isFinite(dose) || dose <= 0 || dose > 200 || Math.round(dose * 10) !== dose * 10) {
    throw new HttpError(400, "ขนาดยาต้องเป็นตัวเลข 1–200 ยูนิต");
  }
  return {
    insulin: text(b.insulin, "ชื่ออินซูลิน", 100, true) as string,
    kind: text(b.kind, "ประเภทอินซูลิน", 100),
    doseUnits: dose,
    ...injectTime(b.injectTime),
    injectSite: text(b.injectSite, "ตำแหน่งฉีด", 100),
  };
}

export function parsePrescriptionInput(body: unknown): PrescriptionInput {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!isCalendarDate(b.effectiveFrom)) throw invalid("วันที่เริ่มใช้");
  // ย้อนหลังไม่เกิน 30 วัน ล่วงหน้าไม่เกิน 1 ปี กันพิมพ์ปีผิด
  if (b.effectiveFrom < bangkokDate(-30) || b.effectiveFrom > bangkokDate(366)) {
    throw new HttpError(400, "วันที่เริ่มใช้ไม่ถูกต้อง กรุณาตรวจวันที่และปี");
  }
  if (!Array.isArray(b.items) || b.items.length === 0) {
    throw new HttpError(400, "คำสั่งยาต้องมีอินซูลินอย่างน้อย 1 รายการ");
  }
  if (b.items.length > MAX_ITEMS) throw new HttpError(400, `ใส่อินซูลินได้ไม่เกิน ${MAX_ITEMS} รายการ`);
  return {
    effectiveFrom: b.effectiveFrom,
    note: text(b.note, "หมายเหตุ", NOTE_MAX),
    items: b.items.map(item),
  };
}

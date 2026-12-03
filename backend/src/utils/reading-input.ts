import type { ReadingInput } from "../model/reading.js";
import { bangkokDate, isCalendarDate } from "./dates.js";
import { HttpError } from "./http-error.js";

const MEALS = ["breakfast", "lunch", "dinner"];
const TEST_TYPES = ["pre", "pp1h", "pp2h"];
/** กรอกย้อนหลังจากสมุดกระดาษได้ไม่เกินเท่านี้ */
const BACKFILL_DAYS = 730;

function text(v: unknown, label: string) {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string" || v.length > 1000) throw new HttpError(400, `${label}ยาวเกินไป`);
  return v.trim() || null;
}

export function parseReadingInput(body: unknown): ReadingInput {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!isCalendarDate(b.date) || b.date > bangkokDate() || b.date < bangkokDate(-BACKFILL_DAYS)) {
    throw new HttpError(400, "วันที่บันทึกไม่ถูกต้อง");
  }
  if (!MEALS.includes(b.meal as string)) throw new HttpError(400, "มื้ออาหารไม่ถูกต้อง");
  if (!TEST_TYPES.includes(b.testType as string)) throw new HttpError(400, "ประเภทการตรวจไม่ถูกต้อง");
  if (typeof b.time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) {
    throw new HttpError(400, "เวลาที่ตรวจไม่ถูกต้อง");
  }
  if (!Number.isInteger(b.value) || (b.value as number) < 20 || (b.value as number) > 600) {
    throw new HttpError(400, "ค่าน้ำตาลต้องอยู่ระหว่าง 20–600");
  }
  return {
    date: b.date,
    meal: b.meal as string,
    testType: b.testType as string,
    time: b.time,
    value: b.value as number,
    food: text(b.food, "รายการอาหาร"),
    note: text(b.note, "หมายเหตุ"),
  };
}

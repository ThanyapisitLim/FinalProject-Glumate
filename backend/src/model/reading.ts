import { pool } from "../db/pool.js";
import { transaction } from "../db/transaction.js";
import { HttpError } from "../utils/http-error.js";
import { ensureTestPlan, lockPatient } from "./test-plan.js";

export type ReadingInput = {
  date: string;
  meal: string;
  testType: string;
  time: string;
  value: number;
  food: string | null;
  note: string | null;
};

// food_photo_url เก็บ key ใน bucket · ส่งให้ browser แค่ชื่อไฟล์ (uuid) ไว้รู้ว่ารูปเปลี่ยน
// measured_time = เวลาที่ตรวจ (ตามตาราง หรือที่ผู้ป่วยแก้) · created_at = เวลาที่กดบันทึกจริงครั้งแรก
// updated_at = แก้ครั้งล่าสุด · แพทย์ใช้ดูว่าค่าไหนกรอกย้อนหลัง
const COLUMNS = `
  id, reading_date AS date, meal, test_type AS "testType", to_char(measured_time, 'HH24:MI') AS time,
  value_mg_dl AS value, COALESCE(food_text, '') AS food, COALESCE(note, '') AS note,
  substring(food_photo_url FROM '([^/]+)\\.jpg$') AS "photoId", created_at AS "createdAt", updated_at AS "updatedAt"`;

export async function listReadings(patientId: string) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM glucose_readings WHERE patient_id = $1 ORDER BY reading_date, measured_time`,
    [patientId],
  );
  return rows;
}

/** 1 ช่องในสมุด = 1 แถว กรอกซ้ำ = แก้ไข (รูปเดิมคงอยู่) */
export function saveReading(patientId: string, r: ReadingInput) {
  return transaction(async (client) => {
    if (!(await lockPatient(client, patientId))) throw new HttpError(403, "กรุณาลงทะเบียนก่อนบันทึกค่า");
    // ค่าแรกทำให้แผนคงที่ ไม่เลื่อนตามวันวินิจฉัยอีก
    await ensureTestPlan(client, patientId);
    const { rows } = await client.query(
      `INSERT INTO glucose_readings
         (patient_id, reading_date, meal, test_type, measured_time, value_mg_dl, food_text, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (patient_id, reading_date, meal, test_type) DO UPDATE SET
         measured_time = EXCLUDED.measured_time, value_mg_dl = EXCLUDED.value_mg_dl,
         food_text = EXCLUDED.food_text, note = EXCLUDED.note
       RETURNING ${COLUMNS}`,
      [patientId, r.date, r.meal, r.testType, r.time, r.value, r.food, r.note],
    );
    return rows[0];
  });
}

/** คืน key ของรูปที่ต้องลบตาม (null = ไม่มีรูป) · undefined = ไม่มีค่านี้หรือไม่ใช่ของผู้ป่วยคนนี้ */
export async function deleteReading(patientId: string, readingId: string) {
  const { rows } = await pool.query<{ key: string | null }>(
    "DELETE FROM glucose_readings WHERE id = $1 AND patient_id = $2 RETURNING food_photo_url AS key",
    [readingId, patientId],
  );
  return rows[0]?.key;
}

/** undefined = ไม่มีค่านี้หรือไม่ใช่ของผู้ป่วยคนนี้ · null = ไม่มีรูป */
export async function getPhotoKey(patientId: string, readingId: string) {
  const { rows } = await pool.query<{ key: string | null }>(
    "SELECT food_photo_url AS key FROM glucose_readings WHERE id = $1 AND patient_id = $2",
    [readingId, patientId],
  );
  return rows[0]?.key;
}

/** คืนแถวใหม่และ key เดิมเพื่อลบไฟล์เก่า */
export function setPhotoKey(patientId: string, readingId: string, key: string | null) {
  return transaction(async (client) => {
    const old = await client.query<{ key: string | null }>(
      "SELECT food_photo_url AS key FROM glucose_readings WHERE id = $1 AND patient_id = $2 FOR UPDATE",
      [readingId, patientId],
    );
    if (!old.rows[0]) return null;
    const { rows } = await client.query(
      `UPDATE glucose_readings SET food_photo_url = $3 WHERE id = $1 AND patient_id = $2 RETURNING ${COLUMNS}`,
      [readingId, patientId, key],
    );
    return { reading: rows[0], oldKey: old.rows[0].key };
  });
}

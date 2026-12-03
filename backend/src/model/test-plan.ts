/**
 * แผนตรวจเริ่มต้น: วันถัดจากวันวินิจฉัย (ไม่มีวันวินิจฉัย = วันที่ลงทะเบียน) วน ก่อนอาหาร → 1 ชม. → 2 ชม.
 * เกณฑ์เริ่มต้นตาม docs/database-erd.md หัวข้อ 4 ยังรอทีมคลินิกยืนยัน
 */
import type { PoolClient } from "pg";
import { pool } from "../db/pool.js";

const ROTATION = "'{pre,pp1h,pp2h}'::test_type[]";
/** ใช้กับแถวของ patients */
const DEFAULT_START = "COALESCE(diagnosed_at + 1, (registered_at AT TIME ZONE 'Asia/Bangkok')::date)";

const DEFAULT_THRESHOLDS = {
  pre: { min: 60, max: 95, maxInclusive: true },
  pp1h: { min: 60, max: 140, maxInclusive: false },
  pp2h: { min: 60, max: 120, maxInclusive: false },
};

/** ล็อกแถวผู้ป่วย แล้วคืนวันเริ่มแผนเริ่มต้น (null = ยังไม่ลงทะเบียน) */
export async function lockPatient(client: PoolClient, patientId: string) {
  const { rows } = await client.query<{ registered: boolean; start: string | null }>(
    `SELECT registered_at IS NOT NULL AS registered, ${DEFAULT_START} AS start
     FROM patients WHERE id = $1 FOR UPDATE`,
    [patientId],
  );
  return rows[0]?.registered ? rows[0].start : null;
}

/** สร้างแผนและเกณฑ์เริ่มต้นถ้ายังไม่มี ไม่ทับของที่แพทย์ตั้งไว้ */
export async function ensureTestPlan(client: PoolClient, patientId: string) {
  await client.query(
    `INSERT INTO test_plans (patient_id, effective_from, rotation)
     SELECT id, ${DEFAULT_START}, ${ROTATION} FROM patients p
     WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM test_plans t WHERE t.patient_id = p.id)`,
    [patientId],
  );
  for (const [type, t] of Object.entries(DEFAULT_THRESHOLDS)) {
    await client.query(
      `INSERT INTO glucose_thresholds (patient_id, test_type, min_mg_dl, max_mg_dl, max_inclusive)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (patient_id, test_type) DO NOTHING`,
      [patientId, type, t.min, t.max, t.maxInclusive],
    );
  }
}

/**
 * แก้วันวินิจฉัยแล้วรอบเลื่อนตาม เฉพาะเมื่อยังไม่มีค่าน้ำตาล และแผนเดิมคือแผนเริ่มต้นที่ระบบสร้าง
 * (ถ้ามีแผนอื่นแปลว่าแพทย์ปรับแล้ว)
 */
export async function dropUnusedDefaultPlan(client: PoolClient, patientId: string, start: string) {
  await client.query(
    `DELETE FROM test_plans
     WHERE patient_id = $1 AND effective_from = $2 AND rotation = ${ROTATION}
       AND (SELECT count(*) FROM test_plans WHERE patient_id = $1) = 1
       AND NOT EXISTS (SELECT 1 FROM glucose_readings WHERE patient_id = $1)`,
    [patientId, start],
  );
}

export async function getTestPlans(patientId: string) {
  const { rows } = await pool.query<{ effectiveFrom: string; rotation: string[] }>(
    `SELECT effective_from AS "effectiveFrom", rotation::text[] AS rotation
     FROM test_plans WHERE patient_id = $1 ORDER BY effective_from`,
    [patientId],
  );
  if (rows.length) return rows;
  // ลงทะเบียนก่อนมีระบบแผนตรวจ: แสดงแผนเริ่มต้นโดยยังไม่เขียนลง DB
  const fallback = await pool.query<{ effectiveFrom: string; rotation: string[] }>(
    `SELECT ${DEFAULT_START} AS "effectiveFrom", ${ROTATION}::text[] AS rotation
     FROM patients WHERE id = $1 AND registered_at IS NOT NULL`,
    [patientId],
  );
  return fallback.rows;
}

export async function getThresholds(patientId: string) {
  const { rows } = await pool.query<{ type: string; min: number; max: number; maxInclusive: boolean }>(
    `SELECT test_type AS type, min_mg_dl AS min, max_mg_dl AS max, max_inclusive AS "maxInclusive"
     FROM glucose_thresholds WHERE patient_id = $1`,
    [patientId],
  );
  const own = rows.map(({ type, ...threshold }) => [type, threshold]);
  return { ...DEFAULT_THRESHOLDS, ...Object.fromEntries(own) };
}

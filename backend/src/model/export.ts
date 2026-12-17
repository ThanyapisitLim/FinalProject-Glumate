/**
 * Export ข้อมูลผู้ป่วยทุกคนของแพทย์ จากหน้ารายชื่อผู้ป่วย (หน้าเว็บทำเป็นไฟล์ CSV เอง)
 * เอาเฉพาะข้อมูลผู้ป่วยและการรักษา ไม่เอาข้อมูลของระบบ: OTP, แชท / รูปแนบ, คำขอ support,
 * LINE, สถานะบัญชี, การยินยอม, key ของรูปใน bucket
 */
import { pool } from "../db/pool.js";
import { listDoctorProfiles } from "./patient.js";

const q = async <T>(sql: string, doctorId: string) => (await pool.query<T & object>(sql, [doctorId])).rows;

export async function exportDoctorPatients(doctorId: string) {
  const [patients, readings, thresholds, testPlans, prescriptions] = await Promise.all([
    listDoctorProfiles(doctorId),
    q(
      `SELECT r.patient_id AS "patientId", r.reading_date AS date, r.meal, r.test_type AS "testType",
              to_char(r.measured_time, 'HH24:MI') AS time, r.value_mg_dl AS value,
              r.food_text AS food, r.note, r.created_at AS "createdAt", r.updated_at AS "updatedAt"
       FROM glucose_readings r JOIN patients p ON p.id = r.patient_id
       WHERE p.doctor_id = $1
       ORDER BY p.hn, r.reading_date, r.measured_time`,
      doctorId,
    ),
    q(
      `SELECT t.patient_id AS "patientId", t.test_type AS "testType", t.min_mg_dl AS min, t.max_mg_dl AS max,
              t.max_inclusive AS "maxInclusive", t.updated_at AS "updatedAt"
       FROM glucose_thresholds t JOIN patients p ON p.id = t.patient_id
       WHERE p.doctor_id = $1
       ORDER BY p.hn, t.test_type`,
      doctorId,
    ),
    q(
      `SELECT t.patient_id AS "patientId", t.effective_from AS "effectiveFrom", t.rotation::text[] AS rotation
       FROM test_plans t JOIN patients p ON p.id = t.patient_id
       WHERE p.doctor_id = $1
       ORDER BY p.hn, t.effective_from`,
      doctorId,
    ),
    // 1 แถว = ยา 1 รายการในคำสั่งยา
    q(
      `SELECT x.patient_id AS "patientId", x.id AS "prescriptionId", x.prescribed_at AS "prescribedAt",
              x.effective_from AS "effectiveFrom", concat(d.prefix, d.first_name, ' ', d.last_name) AS doctor,
              x.note, i.insulin_name AS insulin, i.insulin_type AS kind, i.dose_units::float8 AS "doseUnits",
              i.inject_time_label AS "injectTimeLabel", to_char(i.inject_time, 'HH24:MI') AS "injectTime",
              i.inject_site AS "injectSite"
       FROM prescriptions x
       JOIN patients p ON p.id = x.patient_id
       JOIN doctors d ON d.id = x.doctor_id
       JOIN prescription_items i ON i.prescription_id = x.id
       WHERE p.doctor_id = $1
       ORDER BY p.hn, x.prescribed_at, x.created_at, i.sort_order, i.id`,
      doctorId,
    ),
  ]);
  return { patients, readings, thresholds, testPlans, prescriptions };
}

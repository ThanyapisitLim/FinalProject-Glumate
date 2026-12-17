/**
 * ข้อมูลผู้ป่วยฝั่ง dashboard แพทย์ · ทุกฟังก์ชันรับ doctorId และทำงานกับผู้ป่วยของแพทย์คนนั้นเท่านั้น
 */
import type { PoolClient } from "pg";
import { pool } from "../db/pool.js";
import { transaction } from "../db/transaction.js";
import { HttpError } from "../utils/http-error.js";
import type { MessageInput } from "./message.js";

/** แถวในหน้ารายชื่อผู้ป่วย · ผู้ที่ยังไม่ลงทะเบียนมีแค่ HN กับเบอร์ */
export type PatientSummary = {
  id: string;
  hn: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  edd: string | null;
  diabetesType: string | null;
  registeredAt: Date | null;
  lineLinkedAt: Date | null;
  /** true = แพทย์ปิดใช้งานผู้ป่วยคนนี้ */
  disabled: boolean;
  /** วันที่ของค่าน้ำตาลล่าสุด "YYYY-MM-DD" */
  lastReadingDate: string | null;
  /** ข้อความจากผู้ป่วยที่แพทย์ยังไม่ได้เปิดอ่าน */
  unread: number;
  /** ครั้งล่าสุดที่แพทย์ตอบแชทหรือสั่งยาให้ผู้ป่วยคนนี้ */
  lastFollowUp: Date | null;
  createdAt: Date;
};

export async function listDoctorPatients(doctorId: string) {
  const { rows } = await pool.query<PatientSummary>(
    `SELECT p.id, p.hn, p.phone, p.first_name AS "firstName", p.last_name AS "lastName", p.edd,
            p.diabetes_type AS "diabetesType", p.registered_at AS "registeredAt",
            p.line_linked_at AS "lineLinkedAt", p.disabled, p.created_at AS "createdAt",
            (SELECT max(r.reading_date) FROM glucose_readings r WHERE r.patient_id = p.id) AS "lastReadingDate",
            (SELECT count(*)::int FROM messages m
             WHERE m.patient_id = p.id AND m.sender_type = 'patient' AND m.read_at IS NULL) AS unread,
            GREATEST(
              (SELECT max(m.created_at) FROM messages m WHERE m.patient_id = p.id AND m.sender_type = 'doctor'),
              (SELECT max(x.created_at) FROM prescriptions x WHERE x.patient_id = p.id)
            ) AS "lastFollowUp"
     FROM patients p WHERE p.doctor_id = $1
     ORDER BY p.created_at DESC`,
    [doctorId],
  );
  return rows;
}

/** false = ไม่มีผู้ป่วยนี้ หรือไม่ใช่ผู้ป่วยของแพทย์คนนี้ */
export async function isDoctorsPatient(doctorId: string, patientId: string) {
  const { rowCount } = await pool.query("SELECT 1 FROM patients WHERE id = $1 AND doctor_id = $2", [
    patientId,
    doctorId,
  ]);
  return rowCount === 1;
}

/** คลินิกเพิ่มผู้ป่วยด้วย HN + เบอร์ ผู้ป่วยเชื่อม LINE ที่คลินิกแล้วกรอกข้อมูลที่เหลือเอง */
export async function createPatient(doctorId: string, hn: string, phone: string) {
  try {
    const { rows } = await pool.query<{ id: string }>(
      "INSERT INTO patients (hn, phone, doctor_id) VALUES ($1, $2, $3) RETURNING id",
      [hn, phone, doctorId],
    );
    return rows[0].id;
  } catch (err) {
    if ((err as { code?: string }).code === "23505") throw new HttpError(409, `HN ${hn} มีอยู่ในระบบแล้ว`);
    throw err;
  }
}

/**
 * แก้ HN / เบอร์ของผู้ป่วยที่เพิ่มผิด · ได้เฉพาะก่อนผู้ป่วยลงทะเบียน (หลังจากนั้นผู้ป่วยมีข้อมูลในระบบแล้ว)
 * คืน false ถ้าผู้ป่วยลงทะเบียนไปแล้ว
 */
export async function updatePendingPatient(doctorId: string, patientId: string, hn: string, phone: string) {
  try {
    const { rowCount } = await pool.query(
      "UPDATE patients SET hn = $3, phone = $4 WHERE id = $1 AND doctor_id = $2 AND registered_at IS NULL",
      [patientId, doctorId, hn, phone],
    );
    return rowCount === 1;
  } catch (err) {
    if ((err as { code?: string }).code === "23505") throw new HttpError(409, `HN ${hn} มีอยู่ในระบบแล้ว`);
    throw err;
  }
}

/** ลบผู้ป่วยที่เพิ่มผิด · ได้เฉพาะก่อนลงทะเบียน · คืน false ถ้าลงทะเบียนไปแล้ว */
export async function deletePendingPatient(doctorId: string, patientId: string) {
  try {
    const { rowCount } = await pool.query(
      "DELETE FROM patients WHERE id = $1 AND doctor_id = $2 AND registered_at IS NULL",
      [patientId, doctorId],
    );
    return rowCount === 1;
  } catch (err) {
    // มีข้อมูลอื่นอ้างถึงแล้ว (เช่น ข้อความ) · ไม่ลบข้อมูลสุขภาพทิ้งเงียบ ๆ
    if ((err as { code?: string }).code === "23503") throw new HttpError(409, "ลบไม่ได้ เพราะผู้ป่วยมีข้อมูลในระบบแล้ว");
    throw err;
  }
}

/** แพทย์กดปิด / เปิดใช้งานผู้ป่วย · เก็บใน patients.disabled */
export async function setPatientDisabled(doctorId: string, patientId: string, disabled: boolean) {
  await pool.query("UPDATE patients SET disabled = $3 WHERE id = $1 AND doctor_id = $2", [patientId, doctorId, disabled]);
}

/** แพทย์ตอบแชท · ข้อความกับรูปแนบเข้า DB พร้อมกันหรือไม่เข้าเลย · `photoKeys` อัปโหลดไว้ก่อนแล้ว */
export function createDoctorMessage(doctorId: string, patientId: string, input: MessageInput, photoKeys: string[]) {
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO messages (patient_id, sender_type, doctor_id, subject, body)
       VALUES ($1, 'doctor', $2, $3, $4) RETURNING id`,
      [patientId, doctorId, input.subject, input.body],
    );
    const id = rows[0].id;
    if (photoKeys.length) {
      await client.query(
        `INSERT INTO message_attachments (message_id, file_url, sort_order)
         SELECT $1, key, n - 1 FROM unnest($2::text[]) WITH ORDINALITY AS k(key, n)`,
        [id, photoKeys],
      );
    }
    // ตอบแล้ว = อ่านข้อความก่อนหน้าแล้ว
    await markPatientMessagesRead(patientId, client);
    return id;
  });
}

/** แพทย์เปิดแชท: ข้อความจากผู้ป่วยที่ยังไม่อ่านถือว่าอ่านแล้ว */
export async function markPatientMessagesRead(patientId: string, client: PoolClient | typeof pool = pool) {
  await client.query(
    `UPDATE messages SET read_at = now()
     WHERE patient_id = $1 AND sender_type = 'patient' AND read_at IS NULL`,
    [patientId],
  );
}

export type PrescriptionItemInput = {
  insulin: string;
  kind: string | null;
  doseUnits: number;
  injectTimeLabel: string;
  /** "HH:mm" */
  injectTime: string | null;
  injectSite: string | null;
};

export type PrescriptionInput = { effectiveFrom: string; note: string | null; items: PrescriptionItemInput[] };

/**
 * คำสั่งยา 1 ครั้ง (แก้ไขหรือลบไม่ได้) พร้อมการ์ด "ปรับยา" ในแชทของผู้ป่วย ทั้งหมดใน transaction เดียว
 * prescribed_at = วันนี้ตามเวลาไทย
 */
export function createPrescription(doctorId: string, patientId: string, rx: PrescriptionInput, today: string) {
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO prescriptions (patient_id, doctor_id, prescribed_at, effective_from, note)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [patientId, doctorId, today, rx.effectiveFrom, rx.note],
    );
    const id = rows[0].id;
    for (const [i, item] of rx.items.entries()) {
      await client.query(
        `INSERT INTO prescription_items
           (prescription_id, insulin_name, insulin_type, dose_units, inject_time_label, inject_time, inject_site, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, item.insulin, item.kind, item.doseUnits, item.injectTimeLabel, item.injectTime, item.injectSite, i],
      );
    }
    await client.query(
      `INSERT INTO messages (patient_id, sender_type, system_kind, prescription_id)
       VALUES ($1, 'system', 'med_update', $2)`,
      [patientId, id],
    );
    return id;
  });
}

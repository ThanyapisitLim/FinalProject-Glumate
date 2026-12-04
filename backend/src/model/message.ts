import { pool } from "../db/pool.js";
import { transaction } from "../db/transaction.js";
import { HttpError } from "../utils/http-error.js";

export type MessageInput = { subject: string | null; body: string | null };

/** แชทแสดงแค่ข้อความล่าสุดชุดนี้ (ยังไม่มีเลื่อนดูย้อนหลัง) */
const HISTORY_LIMIT = 300;

// รูปแนบส่งแค่ id ไปให้ browser ขอไฟล์ทีหลัง · med_update แนบอินซูลินตัวแรกของคำสั่งยานั้นไว้แสดงในการ์ด
const COLUMNS = `
  m.id, m.sender_type AS sender, m.system_kind AS kind, m.created_at AS at,
  COALESCE(m.subject, '') AS subject, COALESCE(m.body, '') AS body, m.read_at AS "readAt",
  m.prescription_id AS "prescriptionId",
  (SELECT COALESCE(json_agg(a.id ORDER BY a.sort_order, a.id), '[]')
   FROM message_attachments a WHERE a.message_id = m.id) AS photos,
  (SELECT json_build_object('insulin', i.insulin_name, 'injectTime', i.inject_time_label,
                            'doseUnits', i.dose_units, 'count', count(*) OVER ())
   FROM prescription_items i WHERE i.prescription_id = m.prescription_id
   ORDER BY i.sort_order, i.id LIMIT 1) AS medication`;

/** เก่าสุดอยู่บน พร้อมชื่อแพทย์เจ้าของไข้ไว้แสดงหัวแชท */
export async function listMessages(patientId: string) {
  const [doctor, messages] = await Promise.all([
    pool.query(
      `SELECT concat(d.prefix, d.first_name) AS name,
              COALESCE(NULLIF(d.prefix, ''), left(d.first_name, 1)) AS initials
       FROM patients p JOIN doctors d ON d.id = p.doctor_id WHERE p.id = $1`,
      [patientId],
    ),
    pool.query(
      `SELECT * FROM (
         SELECT ${COLUMNS} FROM messages m WHERE m.patient_id = $1
         ORDER BY m.created_at DESC, m.id DESC LIMIT ${HISTORY_LIMIT}
       ) x ORDER BY at, id`,
      [patientId],
    ),
  ]);
  return { doctor: doctor.rows[0] ?? null, messages: messages.rows };
}

/** ข้อความกับรูปแนบเข้า DB พร้อมกันหรือไม่เข้าเลย · `photoKeys` อัปโหลดไว้ก่อนแล้ว */
export function createPatientMessage(patientId: string, input: MessageInput, photoKeys: string[]) {
  return transaction(async (client) => {
    const { rows: patient } = await client.query<{ registered: boolean }>(
      "SELECT registered_at IS NOT NULL AS registered FROM patients WHERE id = $1",
      [patientId],
    );
    if (!patient[0]?.registered) throw new HttpError(403, "กรุณาลงทะเบียนก่อนส่งข้อความ");
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO messages (patient_id, sender_type, subject, body) VALUES ($1, 'patient', $2, $3) RETURNING id`,
      [patientId, input.subject, input.body],
    );
    const id = rows[0].id;
    if (photoKeys.length) {
      await client.query(
        `INSERT INTO message_attachments (message_id, file_url, sort_order)
         SELECT $1, key, n - 1 FROM unnest($2::text[]) WITH ORDINALITY AS k(key, n)`,
        [id, photoKeys],
      );
    }
    const { rows: saved } = await client.query(`SELECT ${COLUMNS} FROM messages m WHERE m.id = $1`, [id]);
    return saved[0];
  });
}

/** undefined = ไม่มีรูปนี้หรือไม่ใช่ของผู้ป่วยคนนี้ */
export async function getAttachmentKey(patientId: string, attachmentId: string) {
  const { rows } = await pool.query<{ key: string }>(
    `SELECT a.file_url AS key FROM message_attachments a JOIN messages m ON m.id = a.message_id
     WHERE a.id = $1 AND m.patient_id = $2`,
    [attachmentId, patientId],
  );
  return rows[0]?.key;
}

/** ผู้ป่วยเปิดแชท: ข้อความจากแพทย์ที่ยังไม่อ่านถือว่าอ่านแล้ว */
export async function markDoctorMessagesRead(patientId: string) {
  await pool.query(
    `UPDATE messages SET read_at = now()
     WHERE patient_id = $1 AND sender_type = 'doctor' AND read_at IS NULL`,
    [patientId],
  );
}

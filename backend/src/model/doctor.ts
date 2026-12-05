import { pool } from "../db/pool.js";

export type Doctor = { id: string; name: string; email: string };

const NAME = "concat_ws(' ', concat(prefix, first_name), last_name)";

/** แพทย์ที่ใช้อีเมลนี้เข้า dashboard (Google Sign-In) · null = ไม่ได้รับสิทธิ์ */
export async function findDoctorByEmail(email: string) {
  const { rows } = await pool.query<Doctor>(
    `SELECT id, ${NAME} AS name, email FROM doctors WHERE email = $1`,
    [email],
  );
  return rows[0] ?? null;
}

export async function getDoctor(id: string) {
  const { rows } = await pool.query<Doctor>(`SELECT id, ${NAME} AS name, email FROM doctors WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export type DoctorPatient = {
  id: string;
  hn: string;
  phone: string;
  name: string | null;
  registeredAt: Date | null;
  lineLinkedAt: Date | null;
};

/** ผู้ป่วยในความดูแล · ลงทะเบียนล่าสุดอยู่บน คนที่ยังไม่ลงทะเบียนอยู่ท้าย */
export async function listPatients(doctorId: string) {
  const { rows } = await pool.query<DoctorPatient>(
    `SELECT id, hn, phone, NULLIF(concat_ws(' ', first_name, last_name), '') AS name,
            registered_at AS "registeredAt", line_linked_at AS "lineLinkedAt"
     FROM patients WHERE doctor_id = $1
     ORDER BY registered_at DESC NULLS LAST, hn`,
    [doctorId],
  );
  return rows;
}

/** false = ไม่ใช่ผู้ป่วยของแพทย์คนนี้ */
export async function unlinkLine(doctorId: string, patientId: string) {
  const { rowCount } = await pool.query(
    "UPDATE patients SET line_user_id = NULL, line_linked_at = NULL WHERE id = $1 AND doctor_id = $2",
    [patientId, doctorId],
  );
  return rowCount === 1;
}

/** อีเมล Google ที่แพทย์ใช้เข้า dashboard · null = ปิดสิทธิ์ (session เดิมหลุดทันที ดู middleware/require-doctor.ts) */
export async function setDoctorEmail(doctorId: string, email: string | null) {
  await pool.query("UPDATE doctors SET email = $2 WHERE id = $1", [doctorId, email]);
}

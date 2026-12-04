import { pool } from "../db/pool.js";

export type SupportInput = {
  kind: "problem" | "delete_account";
  category: string | null;
  message: string | null;
  appInfo: Record<string, string>;
};

export async function createSupportRequest(patientId: string, r: SupportInput) {
  const { rows } = await pool.query<{ id: string; createdAt: Date }>(
    `INSERT INTO support_requests (patient_id, kind, category, message, app_info)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at AS "createdAt"`,
    [patientId, r.kind, r.category, r.message, JSON.stringify(r.appInfo)],
  );
  return rows[0];
}

/** คำขอลบบัญชีที่ยังไม่ได้จัดการ หน้าตั้งค่าจะได้บอกว่าส่งไปแล้ว */
export async function pendingDeleteRequest(patientId: string) {
  const { rows } = await pool.query<{ createdAt: Date }>(
    `SELECT created_at AS "createdAt" FROM support_requests
     WHERE patient_id = $1 AND kind = 'delete_account' AND resolved_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [patientId],
  );
  return rows[0]?.createdAt ?? null;
}

import { pool } from "../db/pool.js";
import { transaction } from "../db/transaction.js";
import { dropUnusedDefaultPlan, ensureTestPlan, lockPatient } from "./test-plan.js";

export type ProfileInput = {
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  prepregWeightKg: number | null;
  heightCm: number | null;
  edd: string | null;
  diabetesType: string | null;
  diagnosedAt: string | null;
  comorbidities: string[];
  /** ระบุเมื่อเลือก "other" ใน comorbidities */
  comorbidityOther: string | null;
  drugAllergies: string | null;
  treatmentPlans: string[];
  /** ยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต · ตอนบันทึก null = คงค่าเดิม */
  futureResearchConsent: boolean | null;
};

export type PatientProfile = ProfileInput & {
  id: string;
  hn: string;
  phone: string;
  consentAt: Date | null;
  registeredAt: Date | null;
  /** null = ยังไม่ได้ผูก LINE */
  lineLinkedAt: Date | null;
};

// numeric ของ pg คืนเป็น string จึงแปลงเป็น float8
const PROFILE_COLUMNS = `
  id, hn, phone,
  first_name AS "firstName", last_name AS "lastName", birth_date AS "birthDate",
  prepreg_weight_kg::float8 AS "prepregWeightKg", height_cm::float8 AS "heightCm", edd,
  diabetes_type AS "diabetesType", diagnosed_at AS "diagnosedAt", comorbidities,
  comorbidity_other AS "comorbidityOther", drug_allergies AS "drugAllergies", treatment_plans AS "treatmentPlans",
  future_research_consent AS "futureResearchConsent", consent_at AS "consentAt", registered_at AS "registeredAt", line_linked_at AS "lineLinkedAt"`;

export async function findPatientByLogin(hn: string, phone: string) {
  const { rows } = await pool.query<{ id: string; lineUserId: string | null; disabled: boolean }>(
    `SELECT id, line_user_id AS "lineUserId", disabled FROM patients WHERE hn = $1 AND phone = $2`,
    [hn, phone],
  );
  return rows[0] ?? null;
}

/** true = แพทย์ปิดใช้งาน · null = ไม่มีผู้ป่วยนี้ (เช่น ถูกลบไปแล้ว) */
export async function isPatientDisabled(id: string) {
  const { rows } = await pool.query<{ disabled: boolean }>("SELECT disabled FROM patients WHERE id = $1", [id]);
  return rows[0]?.disabled ?? null;
}

/**
 * 1 LINE ต่อ 1 ผู้ป่วย: ถ้า LINE นี้เคยผูกกับคนอื่น ย้ายมาที่คนนี้ และ LINE เดิมของคนนี้หลุดทันที
 */
export function linkLine(patientId: string, lineUserId: string) {
  return transaction(async (client) => {
    await client.query(
      "UPDATE patients SET line_user_id = NULL, line_linked_at = NULL WHERE line_user_id = $1 AND id <> $2",
      [lineUserId, patientId],
    );
    await client.query("UPDATE patients SET line_user_id = $2, line_linked_at = now() WHERE id = $1", [
      patientId,
      lineUserId,
    ]);
  });
}

/** ข้อมูลผู้ป่วยทุกคนของแพทย์ ใช้ export CSV ในหน้ารายชื่อผู้ป่วย · ใหม่สุดก่อน เหมือนหน้ารายชื่อ */
export async function listDoctorProfiles(doctorId: string) {
  const { rows } = await pool.query<PatientProfile>(
    `SELECT ${PROFILE_COLUMNS} FROM patients WHERE doctor_id = $1 ORDER BY created_at DESC`,
    [doctorId],
  );
  return rows;
}

export async function getProfile(id: string) {
  const { rows } = await pool.query<PatientProfile>(
    `SELECT ${PROFILE_COLUMNS} FROM patients WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** ใช้ทั้งลงทะเบียนครั้งแรกและแก้ไข: consent_at / registered_at เก็บเวลาครั้งแรกไว้ */
export function saveProfile(id: string, p: ProfileInput) {
  return transaction(async (client) => {
    const oldStart = await lockPatient(client, id);
    const { rows } = await client.query<PatientProfile>(
      `UPDATE patients SET
         first_name = $2, last_name = $3, birth_date = $4, prepreg_weight_kg = $5, height_cm = $6,
         edd = $7, diabetes_type = $8, diagnosed_at = $9, comorbidities = $10,
         drug_allergies = $11, treatment_plans = $12, comorbidity_other = $13,
         future_research_consent = COALESCE($14, future_research_consent),
         consent_at = COALESCE(consent_at, now()), registered_at = COALESCE(registered_at, now())
       WHERE id = $1
       RETURNING ${PROFILE_COLUMNS}`,
      [
        id, p.firstName, p.lastName, p.birthDate, p.prepregWeightKg, p.heightCm,
        p.edd, p.diabetesType, p.diagnosedAt, p.comorbidities, p.drugAllergies, p.treatmentPlans,
        p.comorbidityOther, p.futureResearchConsent,
      ],
    );
    if (!rows[0]) return null;
    if (oldStart) await dropUnusedDefaultPlan(client, id, oldStart);
    await ensureTestPlan(client, id);
    return rows[0];
  });
}

export async function getLineLink(patientId: string) {
  const { rows } = await pool.query<{ lineUserId: string | null; lineLinkedAt: Date | null }>(
    `SELECT line_user_id AS "lineUserId", line_linked_at AS "lineLinkedAt" FROM patients WHERE id = $1`,
    [patientId],
  );
  return rows[0] ?? null;
}

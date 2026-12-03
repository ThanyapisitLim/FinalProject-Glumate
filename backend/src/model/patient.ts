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
  drugAllergies: string | null;
  treatmentPlans: string[];
};

export type PatientProfile = ProfileInput & {
  id: string;
  hn: string;
  phone: string;
  consentAt: Date | null;
  registeredAt: Date | null;
};

// numeric ของ pg คืนเป็น string จึงแปลงเป็น float8
const PROFILE_COLUMNS = `
  id, hn, phone,
  first_name AS "firstName", last_name AS "lastName", birth_date AS "birthDate",
  prepreg_weight_kg::float8 AS "prepregWeightKg", height_cm::float8 AS "heightCm", edd,
  diabetes_type AS "diabetesType", diagnosed_at AS "diagnosedAt", comorbidities,
  drug_allergies AS "drugAllergies", treatment_plans AS "treatmentPlans",
  consent_at AS "consentAt", registered_at AS "registeredAt"`;

export async function findPatientIdByLogin(hn: string, phone: string) {
  const { rows } = await pool.query<{ id: string }>(
    "SELECT id FROM patients WHERE hn = $1 AND phone = $2",
    [hn, phone],
  );
  return rows[0]?.id ?? null;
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
         drug_allergies = $11, treatment_plans = $12,
         consent_at = COALESCE(consent_at, now()), registered_at = COALESCE(registered_at, now())
       WHERE id = $1
       RETURNING ${PROFILE_COLUMNS}`,
      [
        id, p.firstName, p.lastName, p.birthDate, p.prepregWeightKg, p.heightCm,
        p.edd, p.diabetesType, p.diagnosedAt, p.comorbidities, p.drugAllergies, p.treatmentPlans,
      ],
    );
    if (!rows[0]) return null;
    if (oldStart) await dropUnusedDefaultPlan(client, id, oldStart);
    await ensureTestPlan(client, id);
    return rows[0];
  });
}

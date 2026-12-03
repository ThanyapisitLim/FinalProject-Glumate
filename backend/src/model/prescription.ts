import { pool } from "../db/pool.js";

/** ล่าสุดอยู่บนสุด พร้อมรายการอินซูลินของแต่ละครั้ง */
export async function listPrescriptions(patientId: string) {
  const { rows } = await pool.query(
    `SELECT p.id, concat(d.prefix, d.first_name) AS doctor, p.prescribed_at AS "prescribedAt",
            p.effective_from AS "effectiveFrom", COALESCE(p.note, '') AS note, p.created_at AS "createdAt",
            (SELECT COALESCE(json_agg(json_build_object(
                      'insulin', i.insulin_name, 'kind', COALESCE(i.insulin_type, ''),
                      'doseUnits', i.dose_units,
                      'injectTime', concat_ws(' ', i.inject_time_label, to_char(i.inject_time, 'HH24:MI')),
                      'injectSite', COALESCE(i.inject_site, '')
                    ) ORDER BY i.sort_order, i.id), '[]')
             FROM prescription_items i WHERE i.prescription_id = p.id) AS items
     FROM prescriptions p JOIN doctors d ON d.id = p.doctor_id
     WHERE p.patient_id = $1
     ORDER BY p.prescribed_at DESC, p.created_at DESC`,
    [patientId],
  );
  return rows;
}

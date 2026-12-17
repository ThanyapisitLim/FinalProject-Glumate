-- 005: แพทย์กดปิดใช้งานผู้ป่วยจากหน้ารายชื่อ (/doctor) · true = ปิดใช้งาน
-- เพิ่มคอลัมน์ใหม่ ค่าเริ่มต้น false ผู้ป่วยเดิมทุกคนยังใช้งานได้ตามเดิม:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/005-patient-disabled.sql
-- ย้อนกลับ: ALTER TABLE patients DROP COLUMN disabled;

BEGIN;

ALTER TABLE patients ADD COLUMN IF NOT EXISTS disabled boolean NOT NULL DEFAULT false;

COMMIT;

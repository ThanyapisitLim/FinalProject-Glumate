-- 007: หน้ายินยอมเข้าร่วมโครงการวิจัย (หลังกรอกข้อมูลผู้ป่วย) ถามว่ายินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคตหรือไม่
-- true = ยินยอม · false = ไม่ยินยอม · NULL = ยังไม่ได้ตอบ (ผู้ป่วยที่ลงทะเบียนก่อนมีหน้านี้):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/007-future-research-consent.sql
-- ย้อนกลับ: ALTER TABLE patients DROP COLUMN future_research_consent;

BEGIN;

ALTER TABLE patients ADD COLUMN IF NOT EXISTS future_research_consent boolean;

COMMIT;

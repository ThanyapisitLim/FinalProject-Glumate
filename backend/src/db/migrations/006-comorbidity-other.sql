-- 006: ผู้ป่วยเลือกโรคร่วม "อื่น ๆ" แล้วพิมพ์ระบุว่าเป็นโรคอะไร
-- เพิ่มคอลัมน์ใหม่ เว้นว่างได้ ข้อมูลเดิมไม่เปลี่ยน:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/006-comorbidity-other.sql
-- ย้อนกลับ: ALTER TABLE patients DROP COLUMN comorbidity_other;

BEGIN;

ALTER TABLE patients ADD COLUMN IF NOT EXISTS comorbidity_other varchar(200);

COMMIT;

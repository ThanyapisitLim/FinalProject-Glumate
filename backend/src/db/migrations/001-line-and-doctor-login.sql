-- 001: login แพทย์ (อีเมล + รหัสผ่าน) และการผูก LINE ของผู้ป่วย
-- เพิ่มคอลัมน์ที่เป็น NULL ได้เท่านั้น ไม่กระทบข้อมูลเดิม · ใช้กับ DB ที่สร้างจาก schema.sql ก่อน 4 ธ.ค. 2569:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/001-line-and-doctor-login.sql
-- ย้อนกลับ:
--   ALTER TABLE doctors DROP COLUMN email, DROP COLUMN password_hash;
--   ALTER TABLE patients DROP COLUMN line_user_id, DROP COLUMN line_linked_at;

BEGIN;

ALTER TABLE doctors
  ADD COLUMN IF NOT EXISTS email         varchar(255) UNIQUE CHECK (email = lower(email)),
  ADD COLUMN IF NOT EXISTS password_hash text;

ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS line_user_id   varchar(64) UNIQUE,
  ADD COLUMN IF NOT EXISTS line_linked_at timestamptz;

COMMIT;

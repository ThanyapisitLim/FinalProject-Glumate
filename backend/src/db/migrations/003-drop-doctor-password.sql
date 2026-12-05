-- 003: แพทย์เข้า dashboard ด้วย Google เท่านั้น เลิกใช้อีเมล + รหัสผ่าน จึงลบ hash รหัสผ่านทิ้ง
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/003-drop-doctor-password.sql
-- ย้อนกลับไม่ได้ (hash เดิมหายไป) · ถ้าจำเป็นต้องเพิ่มคอลัมน์ใหม่: ALTER TABLE doctors ADD COLUMN password_hash text;

BEGIN;

ALTER TABLE doctors DROP COLUMN IF EXISTS password_hash;

COMMIT;

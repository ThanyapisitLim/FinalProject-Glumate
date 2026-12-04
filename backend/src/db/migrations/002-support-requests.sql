-- 002: รายงานปัญหา และคำขอลบบัญชีจากหน้าตั้งค่า (ทีมคลินิกจัดการต่อ ไม่ลบข้อมูลอัตโนมัติ)
-- เพิ่มตารางใหม่เท่านั้น ไม่กระทบข้อมูลเดิม:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/002-support-requests.sql
-- ย้อนกลับ: DROP TABLE support_requests;

BEGIN;

CREATE TABLE IF NOT EXISTS support_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id  uuid        NOT NULL REFERENCES patients (id),
  kind        varchar(20) NOT NULL CHECK (kind IN ('problem', 'delete_account')),
  category    varchar(30),
  message     text,
  -- เวอร์ชันแอป, browser, ภาษา, ขนาดจอ · ไม่มีข้อมูลสุขภาพ
  app_info    jsonb       NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS support_requests_patient_id_created_at_idx
  ON support_requests (patient_id, created_at);

COMMIT;

-- 004: เก็บรหัส OTP / รหัสผูก LINE และการนับคำขอรหัสใน DB แทนหน่วยความจำ
-- เดิมรหัสหายเมื่อ backend restart และ backend แต่ละตัวไม่เห็นรหัสของกัน (เช่น dashboard แพทย์ไม่เห็นรหัส)
-- เพิ่มตารางใหม่เท่านั้น ไม่กระทบข้อมูลเดิม:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/004-otp-in-db.sql
-- ย้อนกลับ: DROP TABLE otp_challenges, otp_requests;

BEGIN;

CREATE TABLE IF NOT EXISTS otp_challenges (
  id                 uuid PRIMARY KEY,
  -- HMAC ของ "login:HN|เบอร์" / "link:HN|เบอร์" · ไม่เก็บ HN กับเบอร์ตรง ๆ
  account_hash       char(64)    NOT NULL,
  -- NULL = HN กับเบอร์ไม่ตรงกับใคร ยืนยันไม่มีทางผ่าน
  patient_id         uuid REFERENCES patients (id) ON DELETE CASCADE,
  -- HMAC ของรหัส · รหัสจริงเก็บเฉพาะคำขอผูก LINE เพราะต้องแสดงใน dashboard แพทย์
  code_hash          char(64)    NOT NULL,
  link_code          char(6),
  ref                char(4)     NOT NULL,
  attempts           smallint    NOT NULL DEFAULT 0,
  expires_at         timestamptz NOT NULL,
  -- มีเฉพาะคำขอผูก LINE: ต้องยืนยันจากบัญชี LINE เดียวกับที่ขอ
  link_line_user_id  varchar(64),
  link_line_name     varchar(200),
  link_line_picture  text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CHECK ((link_line_user_id IS NULL) = (link_code IS NULL))
);

CREATE INDEX IF NOT EXISTS otp_challenges_account_hash_idx ON otp_challenges (account_hash);
CREATE INDEX IF NOT EXISTS otp_challenges_expires_at_idx ON otp_challenges (expires_at);
CREATE INDEX IF NOT EXISTS otp_challenges_link_patient_idx ON otp_challenges (patient_id) WHERE link_code IS NOT NULL;

-- เวลาที่ขอรหัสของแต่ละบัญชี ใช้จำกัดจำนวนครั้ง (ทุก backend นับรวมกัน)
CREATE TABLE IF NOT EXISTS otp_requests (
  account_hash  char(64)    NOT NULL,
  requested_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS otp_requests_account_hash_requested_at_idx ON otp_requests (account_hash, requested_at);

COMMIT;

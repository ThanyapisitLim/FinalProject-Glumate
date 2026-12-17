-- Glumate: PostgreSQL schema (13+)
-- ที่มา: docs/database-erd.md · ใช้กับฐานข้อมูลเปล่า:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/schema.sql

BEGIN;

-- ---------- Enums ----------

CREATE TYPE diabetes_type AS ENUM ('gdm_a1', 'gdm_a2', 'type1', 'type2');
CREATE TYPE test_type     AS ENUM ('pre', 'pp1h', 'pp2h');
CREATE TYPE meal          AS ENUM ('breakfast', 'lunch', 'dinner');
CREATE TYPE sender_type   AS ENUM ('patient', 'doctor', 'system');
CREATE TYPE system_kind   AS ENUM ('med_update', 'test_reminder');

-- ---------- Doctors / patients ----------

CREATE TABLE doctors (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prefix     varchar(20),
  first_name varchar(100) NOT NULL,
  last_name  varchar(100) NOT NULL,
  -- อีเมล Google ที่ใช้เข้า dashboard: NULL = ยังเข้าระบบไม่ได้ (ตั้งด้วย npm run doctor:email)
  email      varchar(255) UNIQUE CHECK (email = lower(email)),
  created_at timestamptz  NOT NULL DEFAULT now()
);

-- คลินิกสร้างแถวไว้ก่อน (hn, phone, doctor_id) ส่วนที่เหลือผู้ป่วยกรอกตอนลงทะเบียนและเว้นว่างได้
CREATE TABLE patients (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hn                varchar(50) NOT NULL UNIQUE,
  phone             varchar(10) NOT NULL CHECK (phone ~ '^0[0-9]{9}$'),
  doctor_id         uuid        NOT NULL REFERENCES doctors (id),
  first_name        varchar(100),
  last_name         varchar(100),
  birth_date        date,
  prepreg_weight_kg numeric(5, 2) CHECK (prepreg_weight_kg > 0),
  height_cm         numeric(5, 2) CHECK (height_cm > 0),
  edd               date,
  diabetes_type     diabetes_type,
  diagnosed_at      date,
  comorbidities     text[]      NOT NULL DEFAULT '{}',
  comorbidity_other varchar(200), -- ระบุเมื่อเลือกโรคร่วม "อื่น ๆ"
  drug_allergies    text,
  treatment_plans   text[]      NOT NULL DEFAULT '{}',
  consent_at        timestamptz,
  -- ยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต · NULL = ยังไม่ได้ตอบ
  future_research_consent boolean,
  registered_at     timestamptz, -- NULL = ยังไม่ลงทะเบียน (หน้า 3)
  -- ผูกที่คลินิกต่อหน้าแพทย์ แล้ว OTP ครั้งต่อไปส่งเข้า LINE นี้ · 1 LINE ต่อ 1 ผู้ป่วย
  line_user_id      varchar(64) UNIQUE,
  line_linked_at    timestamptz,
  -- แพทย์กดปิดใช้งานจากหน้ารายชื่อผู้ป่วย
  disabled          boolean     NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  -- ลงทะเบียนเสร็จได้ต่อเมื่อให้ความยินยอมแล้ว
  CHECK (registered_at IS NULL OR consent_at IS NOT NULL)
);

CREATE INDEX patients_doctor_id_idx ON patients (doctor_id);

-- ---------- Glucose ----------

-- ค่าเริ่มต้น 3 แถวต่อผู้ป่วยให้ backend สร้างพร้อมผู้ป่วย (ดู ERD หัวข้อ 4)
-- ไม่ตั้ง DEFAULT ไว้ที่นี่เพราะเกณฑ์ยังรอทีมคลินิกยืนยัน
CREATE TABLE glucose_thresholds (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    uuid        NOT NULL REFERENCES patients (id),
  test_type     test_type   NOT NULL,
  min_mg_dl     smallint    NOT NULL CHECK (min_mg_dl > 0),
  max_mg_dl     smallint    NOT NULL,
  max_inclusive boolean     NOT NULL, -- true: ค่าที่เท่าขอบบนอยู่ในเกณฑ์
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, test_type),
  CHECK (min_mg_dl < max_mg_dl)
);

-- แผนที่ใช้ในวันหนึ่ง = แถวล่าสุดที่ effective_from <= วันนั้น
CREATE TABLE test_plans (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid        NOT NULL REFERENCES patients (id),
  effective_from date        NOT NULL,
  rotation       test_type[] NOT NULL
    CHECK (cardinality(rotation) > 0 AND array_position(rotation, NULL) IS NULL),
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, effective_from)
);

-- 1 ช่องในตารางสมุด = 1 แถว กรอกซ้ำใช้ INSERT ... ON CONFLICT DO UPDATE
CREATE TABLE glucose_readings (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid        NOT NULL REFERENCES patients (id),
  reading_date   date        NOT NULL,
  meal           meal        NOT NULL,
  test_type      test_type   NOT NULL,
  measured_time  time        NOT NULL,
  value_mg_dl    smallint    NOT NULL CHECK (value_mg_dl BETWEEN 20 AND 600), -- ตรงกับ record-form.tsx
  food_text      text,
  food_photo_url text, -- key ใน bucket private "rec" ไม่ใช่ URL
  note           text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, reading_date, meal, test_type)
);

-- ---------- Prescriptions ----------

CREATE TABLE prescriptions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid        NOT NULL REFERENCES patients (id),
  doctor_id      uuid        NOT NULL REFERENCES doctors (id),
  prescribed_at  date        NOT NULL,
  effective_from date        NOT NULL,
  note           text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX prescriptions_patient_id_prescribed_at_idx
  ON prescriptions (patient_id, prescribed_at DESC);
CREATE INDEX prescriptions_doctor_id_idx ON prescriptions (doctor_id);

-- "อย่างน้อย 1 รายการต่อคำสั่งยา" บังคับในแอป (สร้างใน transaction เดียวกัน)
CREATE TABLE prescription_items (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id   uuid          NOT NULL REFERENCES prescriptions (id) ON DELETE CASCADE,
  insulin_name      varchar(100)  NOT NULL,
  insulin_type      varchar(100),
  dose_units        numeric(5, 1) NOT NULL CHECK (dose_units > 0),
  inject_time_label varchar(100)  NOT NULL,
  inject_time       time,
  inject_site       varchar(100),
  sort_order        smallint      NOT NULL DEFAULT 0
);

CREATE INDEX prescription_items_prescription_id_idx ON prescription_items (prescription_id);

-- ---------- Chat ----------

CREATE TABLE messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      uuid        NOT NULL REFERENCES patients (id),
  sender_type     sender_type NOT NULL,
  doctor_id       uuid        REFERENCES doctors (id),
  system_kind     system_kind,
  prescription_id uuid        REFERENCES prescriptions (id),
  subject         varchar(255),
  body            text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  read_at         timestamptz, -- อีกฝั่งอ่านแล้ว
  CONSTRAINT messages_doctor_id_check
    CHECK ((sender_type = 'doctor') = (doctor_id IS NOT NULL)),
  CONSTRAINT messages_system_kind_check
    CHECK ((sender_type = 'system') = (system_kind IS NOT NULL)),
  -- IS NOT DISTINCT FROM: system_kind เป็น NULL ได้ และ CHECK ที่ได้ NULL จะถือว่าผ่าน
  CONSTRAINT messages_prescription_id_check
    CHECK ((system_kind IS NOT DISTINCT FROM 'med_update') = (prescription_id IS NOT NULL))
);

CREATE INDEX messages_patient_id_created_at_idx ON messages (patient_id, created_at);
CREATE INDEX messages_doctor_id_idx ON messages (doctor_id);
CREATE INDEX messages_prescription_id_idx ON messages (prescription_id);

-- ไม่เกิน 4 รูปต่อข้อความ บังคับในแอป
CREATE TABLE message_attachments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid     NOT NULL REFERENCES messages (id) ON DELETE CASCADE,
  file_url   text     NOT NULL, -- key ใน bucket private "mes" ไม่ใช่ URL
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE INDEX message_attachments_message_id_idx ON message_attachments (message_id);

-- ---------- Support ----------

-- รายงานปัญหา / คำขอลบบัญชี จากหน้าตั้งค่า · คลินิกจัดการต่อ ไม่ลบข้อมูลอัตโนมัติ
CREATE TABLE support_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id  uuid        NOT NULL REFERENCES patients (id),
  kind        varchar(20) NOT NULL CHECK (kind IN ('problem', 'delete_account')),
  category    varchar(30),
  message     text,
  app_info    jsonb       NOT NULL DEFAULT '{}', -- เวอร์ชันแอป, browser, ภาษา, ขนาดจอ · ไม่มีข้อมูลสุขภาพ
  created_at  timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX support_requests_patient_id_created_at_idx ON support_requests (patient_id, created_at);

-- ---------- รหัส OTP / รหัสผูก LINE (migration 004) ----------
-- อายุสั้น (5–10 นาที) ลบทิ้งเองตอนขอรหัสใหม่ · ไม่เก็บ HN เบอร์ หรือรหัส login ตรง ๆ (เก็บ HMAC)

CREATE TABLE otp_challenges (
  id                 uuid PRIMARY KEY,
  account_hash       char(64)    NOT NULL, -- HMAC ของ "login:HN|เบอร์" / "link:HN|เบอร์"
  patient_id         uuid REFERENCES patients (id) ON DELETE CASCADE, -- NULL = HN กับเบอร์ไม่ตรงกับใคร
  code_hash          char(64)    NOT NULL,
  link_code          char(6),              -- เฉพาะคำขอผูก LINE: แสดงใน dashboard แพทย์
  ref                char(4)     NOT NULL,
  attempts           smallint    NOT NULL DEFAULT 0,
  expires_at         timestamptz NOT NULL,
  link_line_user_id  varchar(64),
  link_line_name     varchar(200),
  link_line_picture  text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CHECK ((link_line_user_id IS NULL) = (link_code IS NULL))
);

CREATE INDEX otp_challenges_account_hash_idx ON otp_challenges (account_hash);
CREATE INDEX otp_challenges_expires_at_idx ON otp_challenges (expires_at);
CREATE INDEX otp_challenges_link_patient_idx ON otp_challenges (patient_id) WHERE link_code IS NOT NULL;

CREATE TABLE otp_requests (
  account_hash  char(64)    NOT NULL,
  requested_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX otp_requests_account_hash_requested_at_idx ON otp_requests (account_hash, requested_at);

-- ---------- updated_at ----------

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER glucose_thresholds_set_updated_at
  BEFORE UPDATE ON glucose_thresholds
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER glucose_readings_set_updated_at
  BEFORE UPDATE ON glucose_readings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;

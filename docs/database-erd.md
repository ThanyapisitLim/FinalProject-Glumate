# Glumate — ER Diagram (ร่างสำหรับรีวิว)

> อ้างอิง: `glumate-handoff.md` (หัวข้อ 5–7) และ UI ใน `ui/patient/` (แอปผู้ป่วย) กับ `ui/doctor/` (dashboard แพทย์)
> ขอบเขต: ฝั่งผู้ป่วย (เฟสนี้) + ข้อมูลแพทย์เท่าที่ฝั่งผู้ป่วยต้องใช้ (ชื่อแพทย์ในยา/แชท)
> สมมติใช้ **PostgreSQL** (มี enum และ array) — ถ้าเปลี่ยน DB ค่อยปรับ type

---

## 1. Diagram

```mermaid
erDiagram
    doctors ||--o{ patients : "ดูแล"
    doctors ||--o{ prescriptions : "สั่งยา"
    doctors |o--o{ messages : "ตอบแชท"

    patients ||--o{ glucose_thresholds : "เกณฑ์ 3 ประเภท"
    patients ||--o{ test_plans : "แผนการตรวจ"
    patients ||--o{ glucose_readings : "บันทึกค่า"
    patients ||--o{ prescriptions : "ได้รับ"
    patients ||--o{ messages : "แชท"

    prescriptions ||--|{ prescription_items : "อินซูลิน"
    prescriptions |o--o{ messages : "การ์ดปรับยา"
    messages ||--o{ message_attachments : "รูปแนบ (≤4)"

    doctors {
        uuid id PK
        varchar prefix "พญ. / นพ."
        varchar first_name
        varchar last_name
        varchar email UK "Google Sign-In เข้า dashboard (ตัวพิมพ์เล็ก)"
        timestamptz created_at
    }

    patients {
        uuid id PK
        varchar hn UK "คลินิกสร้างไว้ก่อน"
        varchar phone "ใช้คู่กับ HN ตอน login"
        varchar line_user_id UK "ผูกที่คลินิก · OTP ส่งเข้า LINE นี้"
        timestamptz line_linked_at
        uuid doctor_id FK "แพทย์เจ้าของไข้"
        varchar first_name
        varchar last_name
        date birth_date "อายุ = คำนวณ"
        numeric prepreg_weight_kg "BMI = คำนวณ"
        numeric height_cm
        date edd "อายุครรภ์ = คำนวณจาก EDD"
        diabetes_type diabetes_type "gdm_a1|gdm_a2|type1|type2"
        date diagnosed_at
        text_arr comorbidities "text[]"
        varchar comorbidity_other "ระบุเมื่อเลือก other"
        text drug_allergies
        text_arr treatment_plans "text[]"
        timestamptz consent_at "PDPA"
        boolean future_research_consent "ใช้ข้อมูลเพื่อการศึกษาในอนาคต · null = ยังไม่ตอบ"
        timestamptz registered_at "null = ยังไม่กรอกหน้า 3"
        boolean disabled "แพทย์ปิดใช้งาน · default false"
        timestamptz created_at
    }

    glucose_thresholds {
        uuid id PK
        uuid patient_id FK
        test_type test_type "pre|pp1h|pp2h"
        smallint min_mg_dl
        smallint max_mg_dl
        boolean max_inclusive "นับค่าที่เท่าขอบบนว่าอยู่ในเกณฑ์หรือไม่"
        timestamptz updated_at
    }

    test_plans {
        uuid id PK
        uuid patient_id FK
        date effective_from "แผนล่าสุดที่ <= วันนั้นคือแผนที่ใช้"
        test_type_arr rotation "เช่น {pre,pp1h,pp2h}"
        timestamptz created_at
    }

    glucose_readings {
        uuid id PK
        uuid patient_id FK
        date reading_date "วันของช่องในตาราง"
        meal meal "breakfast|lunch|dinner"
        test_type test_type
        time measured_time
        smallint value_mg_dl
        text food_text
        text food_photo_url "1 รูป"
        text note
        timestamptz created_at
        timestamptz updated_at
    }

    prescriptions {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        date prescribed_at "แพทย์ปรับขนาดยา"
        date effective_from "เริ่มใช้แผน"
        text note
        timestamptz created_at
    }

    prescription_items {
        uuid id PK
        uuid prescription_id FK
        varchar insulin_name "Humulin N"
        varchar insulin_type "NPH · ออกฤทธิ์ปานกลาง"
        numeric dose_units
        varchar inject_time_label "ก่อนนอน"
        time inject_time "21:00"
        varchar inject_site "หน้าท้อง"
        smallint sort_order
    }

    messages {
        uuid id PK
        uuid patient_id FK "1 ผู้ป่วย = 1 ห้องแชท"
        sender_type sender_type "patient|doctor|system"
        uuid doctor_id FK "เฉพาะ sender = doctor"
        system_kind system_kind "med_update|test_reminder"
        uuid prescription_id FK "เฉพาะ med_update"
        varchar subject
        text body
        timestamptz created_at
        timestamptz read_at "อีกฝั่งอ่านแล้ว"
    }

    message_attachments {
        uuid id PK
        uuid message_id FK
        text file_url "key ใน bucket mes"
        smallint sort_order
    }
```

> `text_arr` = `text[]`, `test_type_arr` = `test_type[]` (Mermaid เขียน `[]` ในชื่อ type ไม่ได้ในบาง renderer)

---

## 2. Enum

| enum | ค่า |
|---|---|
| `diabetes_type` | `gdm_a1`, `gdm_a2`, `type1`, `type2` |
| `test_type` | `pre` (ก่อนอาหาร), `pp1h` (หลัง 1 ชม.), `pp2h` (หลัง 2 ชม.) |
| `meal` | `breakfast`, `lunch`, `dinner` |
| `sender_type` | `patient`, `doctor`, `system` |
| `system_kind` | `med_update` (ปรับยา), `test_reminder` (ถึงเวลาตรวจ — สำรองไว้สำหรับช่องทางแจ้งเตือนในอนาคต ไม่แสดงในแชท) |

---

## 3. Constraint สำคัญ

- `patients.hn` UNIQUE — login หา patient ด้วย `hn` + เช็ก `phone` ตรงกัน
- `glucose_readings` UNIQUE (`patient_id`, `reading_date`, `meal`, `test_type`) — 1 ช่องในตารางสมุด = 1 แถว, กรอกซ้ำ = แก้ไข
- `glucose_thresholds` UNIQUE (`patient_id`, `test_type`) — สร้างค่าเริ่มต้นตามตารางด้านล่าง และให้แพทย์ปรับได้
- `test_plans` UNIQUE (`patient_id`, `effective_from`)
- แผนเริ่มต้นสร้างตอนลงทะเบียน: `effective_from` = วันวินิจฉัย + 1 วัน (ไม่มีวันวินิจฉัย = วันที่ลงทะเบียน), `rotation` = `{pre,pp1h,pp2h}` · แก้วันวินิจฉัยแล้วแผนเลื่อนตามเฉพาะเมื่อยังไม่มีค่าน้ำตาลและแพทย์ยังไม่ปรับแผน
- `glucose_readings.food_photo_url` เก็บ key ใน bucket private `rec` ไม่ใช่ URL · 0–1 รูปต่อการบันทึก
- `messages`: CHECK ให้ `doctor_id` มีค่าเฉพาะตอน `sender_type = 'doctor'` และ `system_kind` มีค่าเฉพาะตอน `sender_type = 'system'`
- `message_attachments` ไม่เกิน 4 รูปต่อข้อความ (JPEG รูปละไม่เกิน 2 MB) — บังคับในแอป · `file_url` เก็บ key ใน bucket private `mes` ไม่ใช่ URL · ข้อความกับรูปแนบบันทึกใน transaction เดียวกัน
- `messages.read_at` ของข้อความแพทย์ถูกตั้งเมื่อผู้ป่วยเปิดหน้าแชท (`PUT /api/messages/read`) · ของข้อความผู้ป่วยรอ dashboard แพทย์ตั้ง แล้วแอปแสดง "อ่านแล้ว"

---

## 4. ค่าที่ "คำนวณ" ไม่เก็บลง DB

| ค่า | คำนวณจาก |
|---|---|
| อายุ | `birth_date` |
| BMI + label | `prepreg_weight_kg`, `height_cm` (เกณฑ์เอเชีย) |
| อายุครรภ์ (สัปดาห์ + วัน) | `edd` → GA = 280 − (edd − วันนี้) วัน · ถ้าผู้ป่วยกรอกแค่อายุครรภ์ ให้แปลงเป็น EDD ก่อนบันทึก |
| สถานะค่า (ในเกณฑ์/สูง/ต่ำ) | เทียบ `value_mg_dl` กับ `glucose_thresholds` รวมกฎค่าที่เท่าขอบบน |
| ประเภทการตรวจของวัน | `test_plans.rotation[(วันนั้น − effective_from) mod ความยาว]` |
| สถานะช่องและการเตือน | คำนวณจากประเภทตรวจ เวลามื้อ และการมีค่าที่บันทึกแล้ว ตามกฎด้านล่าง |
| สถิติหน้ากราฟ (วันที่บันทึก, จำนวนค่า, % ในเกณฑ์) | query จาก `glucose_readings` |
| รายการ "การแจ้งเตือน" หน้าหลัก | ดูหัวข้อ 5 |

**ค่าเริ่มต้นใน frontend ปัจจุบัน (mg/dL)**

| ประเภทตรวจ | อยู่ในเกณฑ์ | `max_inclusive` |
|---|---|---|
| ก่อนอาหาร (`pre`) | 60 ถึง 95 รวม 95 | `true` |
| หลังอาหาร 1 ชม. (`pp1h`) | ตั้งแต่ 60 แต่ต่ำกว่า 140; 140 พอดีคือสูง | `false` |
| หลังอาหาร 2 ชม. (`pp2h`) | ตั้งแต่ 60 แต่ต่ำกว่า 120; 120 พอดีคือสูง | `false` |

ค่าต่ำกว่าขอบล่างถือว่าต่ำ เกณฑ์ข้างต้นอ้างพฤติกรรมของหน้าเดโม ไม่ใช่เกณฑ์ที่ยืนยันให้ใช้ทางคลินิก โดยเฉพาะขอบล่างหลังอาหารให้ทีมคลินิกยืนยันก่อนใช้จริง

**เวลาแจ้งเตือนต่อมื้อ**

- ก่อนอาหาร (`pre`): เตือนให้ตรวจทันทีเมื่อถึงเวลามื้อและยังไม่มีค่า เพื่อให้ตรวจก่อนเริ่มกิน ไม่ต้องรออีก 1 ชั่วโมง
- หลังอาหาร 1 ชม. (`pp1h`): ถ้ากิน 08:00 และยังไม่มีค่า ให้เตือนเมื่อถึง 09:00
- หลังอาหาร 2 ชม. (`pp2h`): ถ้ากิน 08:00 และยังไม่มีค่า ให้เตือนเมื่อถึง 10:00 ตามชนิดการตรวจของวัน
- หน้าเดโมยังไม่เก็บเวลาเริ่มกินจริง จึงใช้เวลามื้อตามตารางเป็นตัวตั้ง ถ้าจะนับจากเวลาที่ผู้ป่วยกินจริง ต้องมีข้อมูลเวลาเริ่มมื้อก่อน ไม่ใช้เวลาที่ตรวจหรือเวลาที่กดบันทึกแทน

**สถานะช่อง**

- มีค่าที่บันทึกแล้ว → แสดงผลในเกณฑ์ / สูง / ต่ำ และไม่แจ้งเตือนซ้ำสำหรับช่องนั้น
- ไม่มีค่าและประเภทนั้นไม่อยู่ในแผนของวัน → **ไม่ต้องตรวจ**
- ไม่มีค่าและยังไม่ถึงเวลาตรวจ → **รอกรอก**
- ไม่มีค่าและถึงเวลาตรวจแล้ว → **ถึงเวลาตรวจ** และแสดงการเตือน
- ไม่มีค่าและเวลาตรวจอยู่ก่อนลงทะเบียน → **กรอกย้อนหลังได้** (`+`) ไม่นับเป็นลืมกรอก
- ไม่มีค่าและเลยเวลาตรวจไป 1 ชั่วโมง → **ลืมกรอก** ตาม frontend ปัจจุบัน นี่เป็นสถานะแยกจากการเตือนตอนถึงเวลาตรวจ

---

## 5. ต่างจาก Data Model ร่างใน handoff ตรงไหน และทำไม

1. **ตัดตาราง `Notification`** — การแจ้งเตือนจากแพทย์ 2 แบบหาได้จาก `messages`:
   - "คุณหมอตอบกลับแล้ว" = `messages` ที่ `sender_type = 'doctor'` และ `read_at IS NULL`
   - "คำสั่งยาใหม่" = `messages` ที่ `system_kind = 'med_update'` (ระบบสร้างข้อความนี้ทุกครั้งที่มี prescription ใหม่) → จุดชมพูใช้ `read_at`
   การเตือนถึงเวลาตรวจและสถานะลืมกรอกคำนวณจากกฎในหัวข้อ 4 ส่วน LINE/SMS หรือประวัติการส่งไม่อยู่ในขอบเขตนี้
2. **`TestSchedule` รายวัน → `test_plans` แบบ rotation** — แพทย์ตั้งครั้งเดียว ไม่ต้องมี job สร้างแถวทุกวัน และเก็บประวัติได้ (เปลี่ยนแผน = เพิ่มแถวใหม่ที่ `effective_from` ใหม่)
3. **`ref_id` ลอย ๆ ใน `Message` → `prescription_id` FK จริง** — ตอนนี้มีแค่การ์ดปรับยาที่ต้องอ้างอิงข้อมูลอื่น (การ์ด "ถึงเวลาตรวจ" ดึง progress จาก readings ของวันนั้นได้เลย)
4. **`food_photos[]` → `food_photo_url` คอลัมน์เดียว** — หน้า 6 มีปุ่มถ่ายรูปอาหารปุ่มเดียว
5. **`attachments[]` ใน Message → ตาราง `message_attachments`** — แนบได้หลายรูป (สูงสุด 4) และต้องเรียงลำดับ
6. **ตัด `ga_weeks`, `ga_days`** — เปลี่ยนทุกวัน ถ้าเก็บจะเก่าทันที เก็บ `edd` อย่างเดียวพอ
7. **เพิ่ม `doctors` และ `patients.doctor_id`** — UI แสดงชื่อแพทย์ในหน้ายาและหัวแชท จึงต้องมีตารางแพทย์ขั้นต่ำ (ยังไม่มี login แพทย์ — รอเฟส Dashboard)
8. **เพิ่ม `registered_at`** — ใช้ตัดสินหลัง OTP ว่าจะไปหน้า 3 (ลงทะเบียน) หรือหน้า 4 (หน้าหลัก)

---

## 6. สิ่งที่ตั้งใจ "ไม่ใส่" ในรอบนี้

- **ตาราง session** — session เป็น JWT ใน cookie ไม่ได้เก็บใน DB
  (รหัส OTP / รหัสผูก LINE เก็บในตาราง `otp_challenges` + `otp_requests` ตั้งแต่ migration 004 ไม่อยู่ในแผนภาพนี้เพราะเป็นข้อมูลชั่วคราว 5–10 นาที ดู `schema.sql`)
- **ตาราง master ของยาอินซูลิน / โรคร่วม / แผนการรักษา** — ตอนนี้เก็บเป็น text / text[] ก่อน ตัวเลือกใน UI fix อยู่แล้ว
- **การบันทึกว่าฉีดยาแล้ว** — handoff ระบุว่าไม่มี
- **ระบบนัด (appointments)** — เว็บนี้ไม่ทำนัด จึงตัดการแจ้งเตือน "นัด OPD" ออกจากหน้าหลักด้วย
- **audit log / soft delete / ประวัติการแก้เกณฑ์** — ยังไม่มีใน requirement

---

## 7. ข้อที่อยากให้รีวิว / ตัดสินใจ

1. ผู้ป่วยต้องถูก **คลินิกสร้าง record (HN + เบอร์) ไว้ก่อน** ถึงจะ login ได้ ใช่ไหม? (ข้อความ "เข้าใช้งานไม่ได้? ติดต่อคลินิก" ทำให้เข้าใจแบบนั้น) — ถ้าให้สมัครเองได้ ต้องเปลี่ยน flow
2. ผู้ป่วย 1 คน **มีแพทย์ดูแลคนเดียว** (`patients.doctor_id`) พอไหม หรือเป็นทีมแพทย์หลายคนตอบแชทร่วมกัน
3. แผนการตรวจแบบ rotation (วันละ 1 ประเภท × 3 มื้อ) ครอบคลุมพอไหม หรือแพทย์อยากกำหนดรายวันเอง
4. ถ้าแพทย์แก้เกณฑ์ภายหลัง สถานะของค่าเก่าจะเปลี่ยนตามเกณฑ์ใหม่ — โอเคไหม หรือต้องเก็บสถานะ ณ เวลาที่บันทึก
5. รูปอาหาร 1 รูปต่อการบันทึกพอไหม

/**
 * Long texts for the pages inside settings, in both languages (too long for lib/en.ts).
 * Guide and FAQ describe how the app works. Privacy and terms are DRAFTS: the hospital's legal and
 * clinical teams must write or approve the final wording before real patients use the app.
 */
export type Section = { title?: string; body?: string[]; list?: string[] };
export type Doc = { th: Section[]; en: Section[] };

export const GUIDE: Doc = {
  th: [
    {
      title: "เข้าสู่ระบบ",
      list: [
        "ครั้งแรกทำที่คลินิก: กรอก HN และเบอร์โทร ระบบจะพาไปเชื่อม LINE แล้วกรอกรหัสที่คุณหมอบอก",
        "ครั้งต่อไป: กรอก HN และเบอร์โทร รหัส OTP จะส่งเข้า LINE ของคุณ",
        "อย่าบล็อก Glumate ใน LINE ไม่อย่างนั้นจะไม่ได้รับรหัส",
      ],
    },
    {
      title: "ตารางการตรวจ",
      body: [
        "ตรวจวันละ 1 แบบ ครบ 3 มื้อ แล้ววนไปทุกวัน: ก่อนอาหาร → หลังอาหาร 1 ชม. → หลังอาหาร 2 ชม. เริ่มวันถัดจากวันที่ได้รับการวินิจฉัย",
      ],
      list: [
        "ก่อนอาหาร: 08:00 · 12:00 · 17:00",
        "หลังอาหาร 1 ชม.: 09:00 · 13:00 · 18:00",
        "หลังอาหาร 2 ชม.: 10:00 · 14:00 · 19:00",
        "หลังอาหารเริ่มนับตั้งแต่คำแรก",
      ],
    },
    {
      title: "บันทึกค่าน้ำตาล",
      list: [
        "กดปุ่ม \"บันทึกค่า\" ที่หน้าหลัก หรือกดช่องในหน้าบันทึกน้ำตาล",
        "ตรวจว่ามื้อและประเภทการตรวจถูกต้อง แล้วกรอกเวลาและค่า (mg/dL)",
        "จะเขียนว่ากินอะไร แนบรูปอาหาร 1 รูป หรือจดหมายเหตุไว้ด้วยก็ได้",
        "กรอกผิดช่อง: เปิดช่องนั้นแล้วแก้ไขค่า หรือกดปุ่มถังขยะข้างปุ่มบันทึกเพื่อลบ",
        "กรอกย้อนหลังได้ เช่น ค่าที่จดในสมุดกระดาษ",
      ],
    },
    {
      title: "สีในตาราง",
      list: [
        "เขียว: อยู่ในเกณฑ์",
        "ส้ม ↑: สูงกว่าเกณฑ์",
        "ฟ้า ↓: ต่ำกว่าเกณฑ์",
        "กรอบแดง !: ลืมกรอก (เลยเวลาตรวจมาแล้ว 1 ชั่วโมง)",
        "เกณฑ์เริ่มต้น: ก่อนอาหาร 60–95 · หลัง 1 ชม. น้อยกว่า 140 · หลัง 2 ชม. น้อยกว่า 120 mg/dL คุณหมออาจปรับให้เหมาะกับคุณ",
      ],
    },
    {
      title: "ยาและการคุยกับคุณหมอ",
      list: [
        "หน้า \"ยา\" แสดงคำสั่งยาทุกครั้ง ล่าสุดอยู่บนสุด",
        "แท็บ \"ข้อความ\" ส่งคำถามถึงคุณหมอพร้อมรูปได้ 4 รูป คุณหมอตอบในเวลาทำการ",
        "แชทไม่ใช่ช่องทางฉุกเฉิน ถ้ามีอาการรุนแรงให้โทร 1669",
      ],
    },
  ],
  en: [
    {
      title: "Signing in",
      list: [
        "The first time, at the clinic: enter your HN and phone number, link LINE, then enter the code your doctor gives you.",
        "After that: enter your HN and phone number and the code is sent to your LINE.",
        "Don't block Glumate in LINE, or the codes can't reach you.",
      ],
    },
    {
      title: "Test schedule",
      body: [
        "One kind of test a day, at all three meals, rotating: before meals → 1 hour after → 2 hours after. It starts the day after your diagnosis.",
      ],
      list: [
        "Before meals: 08:00 · 12:00 · 17:00",
        "1 hour after: 09:00 · 13:00 · 18:00",
        "2 hours after: 10:00 · 14:00 · 19:00",
        "\"After a meal\" counts from the first bite.",
      ],
    },
    {
      title: "Recording a value",
      list: [
        "Tap \"Record\" on the home screen, or tap a cell in the logbook.",
        "Check the meal and test type, then enter the time and the value (mg/dL).",
        "You can add what you ate, one food photo, and a note.",
        "Wrong cell? Open it to change the value, or tap the bin next to Save to delete it.",
        "You can fill in past days, for example from a paper logbook.",
      ],
    },
    {
      title: "Colours in the logbook",
      list: [
        "Green: in range",
        "Orange ↑: above range",
        "Blue ↓: below range",
        "Red outline !: missed (1 hour past the test time)",
        "Default ranges: before meals 60–95 · 1 h after below 140 · 2 h after below 120 mg/dL. Your doctor may set your own.",
      ],
    },
    {
      title: "Medicines and your doctor",
      list: [
        "\"Meds\" lists every prescription, newest first.",
        "The \"Messages\" tab sends your doctor a question with up to 4 photos. Replies come during office hours.",
        "Chat isn't for emergencies. If you feel very unwell, call 1669.",
      ],
    },
  ],
};

export const FAQ: { th: [string, string][]; en: [string, string][] } = {
  th: [
    ["ไม่ได้รับรหัส OTP ทำอย่างไร", "ตรวจว่ายังเป็นเพื่อนกับ Glumate ใน LINE และไม่ได้บล็อกไว้ แล้วกด \"ส่งรหัสใหม่\" หลังครบ 1 นาที ถ้ายังไม่ได้ ให้ติดต่อคลินิก"],
    ["เปลี่ยนมือถือหรือบัญชี LINE ใหม่", "ถ้ายังใช้บัญชี LINE เดิม แค่ล็อกอิน LINE ในเครื่องใหม่ ถ้าเปลี่ยนบัญชี LINE ให้คลินิกยกเลิกการเชื่อมแล้วเชื่อมใหม่ที่คลินิก"],
    ["ลืมกรอกค่าบางมื้อ", "กรอกย้อนหลังได้เลย กดช่องที่มีกรอบแดงในหน้าบันทึกน้ำตาล"],
    ["กรอกค่าผิด", "เปิดช่องนั้นแล้วแก้ไขค่า แล้วกดบันทึก หรือกดปุ่มถังขยะเพื่อลบ"],
    ["วันนี้ไม่ได้ตรวจตามตาราง", "บันทึกค่าที่ตรวจได้ตามจริง แล้วเล่าให้คุณหมอฟังในแชทหรือวันนัด"],
    ["ใครเห็นข้อมูลของฉันบ้าง", "คุณ และทีมแพทย์เจ้าของไข้ที่คลินิก อ่านรายละเอียดได้ในนโยบายความเป็นส่วนตัว"],
    ["ค่าน้ำตาลสูงหรือต่ำมาก ควรทำอย่างไร", "ทำตามที่คุณหมอแนะนำไว้ ถ้ามีอาการผิดปกติรุนแรงให้โทร 1669 ทันที แชทไม่ใช่ช่องทางฉุกเฉิน"],
  ],
  en: [
    ["I didn't get the code", "Check that Glumate is still your friend in LINE and isn't blocked, then tap \"Resend code\" after 1 minute. If it still doesn't come, contact the clinic."],
    ["New phone or new LINE account", "Same LINE account: just sign in to LINE on the new phone. New LINE account: ask the clinic to unlink the old one, then link again at the clinic."],
    ["I missed some readings", "You can fill them in later: tap the red-outlined cells in the logbook."],
    ["I entered a wrong value", "Open that cell, change the value and save, or tap the bin to delete it."],
    ["I couldn't follow the schedule today", "Record what you actually measured and tell your doctor in the chat or at your appointment."],
    ["Who can see my data?", "You and your doctor's team at the clinic. See the privacy policy for details."],
    ["My value is very high or very low", "Follow your doctor's advice. If you feel very unwell, call 1669 now. Chat isn't for emergencies."],
  ],
};

export const EMERGENCY: { th: string[]; en: string[] } = {
  th: [
    "เลือดออกทางช่องคลอด",
    "น้ำเดิน",
    "ปวดท้องรุนแรง หรือท้องแข็งบ่อย",
    "ลูกดิ้นน้อยลงหรือไม่ดิ้น",
    "ปวดศีรษะมาก ตาพร่ามัว",
    "ชัก หมดสติ หรือหน้ามืด ใจสั่น เหงื่อออกมาก",
  ],
  en: [
    "Bleeding from the vagina",
    "Your waters break",
    "Severe tummy pain or frequent tightening",
    "Your baby moves less or not at all",
    "Bad headache or blurred vision",
    "Fits, fainting, or feeling faint, shaky and sweaty",
  ],
};

export const PRIVACY: Doc = {
  th: [
    {
      title: "ข้อมูลที่เราเก็บ",
      list: [
        "HN และเบอร์โทรที่คลินิกลงทะเบียนไว้",
        "ข้อมูลที่คุณกรอก: ชื่อ วันเกิด น้ำหนัก ส่วนสูง อายุครรภ์ กำหนดคลอด ประเภทเบาหวาน โรคร่วม ประวัติแพ้ยา แผนการรักษา",
        "ค่าน้ำตาล เวลาที่ตรวจ อาหาร รูปอาหาร และหมายเหตุ",
        "ข้อความและรูปที่ส่งคุยกับคุณหมอ",
        "บัญชี LINE ที่เชื่อม (รหัสผู้ใช้ ชื่อ และรูปโปรไฟล์)",
        "ข้อมูลอุปกรณ์เมื่อคุณรายงานปัญหา (เวอร์ชันแอป เบราว์เซอร์ ขนาดจอ)",
      ],
    },
    {
      title: "ใช้เพื่ออะไร",
      list: [
        "ให้ทีมแพทย์ติดตามระดับน้ำตาลและปรับการรักษาระหว่างตั้งครรภ์",
        "ส่งรหัสเข้าสู่ระบบและการแจ้งเตือนเกี่ยวกับการดูแลของคุณ",
        "แก้ไขปัญหาการใช้งานแอป",
      ],
      body: ["ข้อมูลสุขภาพเป็นข้อมูลอ่อนไหว เราใช้ตามความยินยอมที่คุณให้ไว้ตอนลงทะเบียน ไม่ขาย และไม่ใช้เพื่อโฆษณา"],
    },
    {
      title: "ใครเห็นข้อมูล",
      body: ["คุณ และทีมแพทย์เจ้าของไข้ของคลินิกเท่านั้น รูปทั้งหมดเก็บแบบส่วนตัว เปิดได้เฉพาะผ่านแอปหลังเข้าสู่ระบบ"],
    },
    {
      title: "เก็บไว้ที่ไหนและนานเท่าไร",
      body: [
        "ฐานข้อมูลและที่เก็บไฟล์ของผู้ให้บริการคลาวด์ ในภูมิภาคสิงคโปร์ ข้อมูลเข้ารหัสระหว่างส่ง",
        "ระยะเวลาเก็บ: [รอโรงพยาบาลกำหนด]",
      ],
    },
    {
      title: "สิทธิ์ของคุณตาม พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล",
      list: [
        "ขอดูหรือขอสำเนาข้อมูลของคุณ",
        "แก้ไขข้อมูล: เมนู \"แก้ไขข้อมูลผู้ใช้งาน\"",
        "ถอนความยินยอม หรือขอลบบัญชีและข้อมูล: เมนู \"ขอลบบัญชีและข้อมูล\"",
        "ร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล",
      ],
    },
    { title: "ติดต่อ", body: ["คลินิกฝากครรภ์: [รอข้อมูลติดต่อจากโรงพยาบาล]"] },
  ],
  en: [
    {
      title: "What we collect",
      list: [
        "The HN and phone number the clinic registered",
        "What you enter: name, date of birth, weight, height, gestational age, due date, diabetes type, other conditions, drug allergies, treatment plan",
        "Glucose values, test times, food, food photos and notes",
        "Messages and photos you send to your doctor",
        "The LINE account you link (user ID, name and profile picture)",
        "Device details when you report a problem (app version, browser, screen size)",
      ],
    },
    {
      title: "Why",
      list: [
        "So your doctor's team can follow your glucose and adjust your care during pregnancy",
        "To send sign-in codes and notices about your care",
        "To fix problems with the app",
      ],
      body: ["Health data is sensitive. We use it based on the consent you gave when registering. We never sell it or use it for advertising."],
    },
    {
      title: "Who can see it",
      body: ["Only you and your doctor's team at the clinic. All photos are private and open only in the app after signing in."],
    },
    {
      title: "Where and how long",
      body: [
        "In a cloud provider's database and file storage in the Singapore region. Data is encrypted in transit.",
        "Retention period: [to be set by the hospital]",
      ],
    },
    {
      title: "Your rights under Thailand's PDPA",
      list: [
        "See or get a copy of your data",
        "Correct it: \"Edit my information\"",
        "Withdraw consent or ask to delete your account and data: \"Delete my account and data\"",
        "Complain to the Personal Data Protection Committee",
      ],
    },
    { title: "Contact", body: ["Antenatal clinic: [contact details from the hospital]"] },
  ],
};

export const TERMS: Doc = {
  th: [
    {
      list: [
        "Glumate ใช้บันทึกค่าน้ำตาลและติดต่อทีมแพทย์ระหว่างตั้งครรภ์ ไม่ใช่เครื่องมือวินิจฉัยหรือรักษาโรค",
        "ทำตามคำแนะนำของแพทย์เสมอ อย่าเปลี่ยนยาหรือขนาดยาเองจากค่าที่เห็นในแอป",
        "แชทกับคุณหมอตอบในเวลาทำการ ไม่ใช่ช่องทางฉุกเฉิน กรณีฉุกเฉินโทร 1669",
        "บันทึกค่าตามจริง เพื่อให้คุณหมอดูแลได้ถูกต้อง",
        "เก็บรหัส OTP เป็นความลับ อย่าบอกผู้อื่น รวมถึงผู้ที่อ้างว่าเป็นเจ้าหน้าที่",
        "ถ้าสงสัยว่ามีคนอื่นเข้าบัญชีของคุณ ให้แจ้งคลินิกทันที",
      ],
    },
  ],
  en: [
    {
      list: [
        "Glumate records glucose values and connects you with your care team during pregnancy. It doesn't diagnose or treat.",
        "Always follow your doctor's advice. Don't change medicines or doses because of what you see in the app.",
        "Chat is answered during office hours and isn't for emergencies. In an emergency, call 1669.",
        "Record your real values so your doctor can care for you properly.",
        "Keep sign-in codes secret. Never share them, even with someone who says they're staff.",
        "If you think someone else used your account, tell the clinic straight away.",
      ],
    },
  ],
};

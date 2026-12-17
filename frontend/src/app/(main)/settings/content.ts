/**
 * Long texts for the pages inside settings, in both languages (too long for lib/en.ts).
 * Guide and FAQ describe how the app works. Terms are the project's participant information sheet.
 * Privacy is a DRAFT: the hospital's legal and clinical teams must write or approve the final wording
 * before real patients use the app.
 */
/** `sub`: the title is a numbered step under the section before it (a smaller heading). */
export type Section = { title?: string; sub?: boolean; body?: string[]; list?: string[] };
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

/**
 * The research project's information sheet for participants ("เอกสารชี้แจงข้อมูลสำหรับผู้เข้าร่วมโครงการ"),
 * from "วัตถุประสงค์ของโครงการ" to "การเข้าร่วมโครงการโดยสมัครใจ", then the app's own rules.
 * Thai is the document's wording; English is a translation.
 */
export const TERMS: Doc = {
  th: [
    {
      title: "วัตถุประสงค์ของโครงการ",
      body: [
        "โครงการนี้มีวัตถุประสงค์เพื่อพัฒนาและทดลองใช้งาน Web Application ซึ่งเป็นเครื่องมือช่วยสนับสนุนการดูแลผู้ป่วยเบาหวานในขณะตั้งครรภ์ โดยมีเป้าหมายเพื่อ",
      ],
      list: [
        "ช่วยให้ผู้ป่วยสามารถบันทึกระดับน้ำตาลในเลือดจากการตรวจด้วยตนเองได้อย่างเป็นระบบ",
        "ช่วยให้ผู้ป่วยสามารถส่งรายงานระดับน้ำตาลให้แพทย์ผ่าน Web Application",
        "ช่วยให้แพทย์สามารถตรวจสอบข้อมูลระดับน้ำตาลและติดตามการควบคุมระดับน้ำตาลของผู้ป่วยได้สะดวกขึ้น",
        "สนับสนุนการสื่อสารระหว่างผู้ป่วยและแพทย์เกี่ยวกับการติดตามระดับน้ำตาลและการปรับแผนการรักษา",
        "ประเมินความสะดวกในการใช้งานและความเหมาะสมของ Web Application สำหรับนำไปใช้จริงในการดูแลผู้ป่วยเบาหวานในขณะตั้งครรภ์",
      ],
    },
    {
      title: "ขั้นตอนการเข้าร่วมโครงการ",
      body: [
        "หากท่านยินยอมเข้าร่วมโครงการ ท่านจะได้รับการลงทะเบียนเข้าใช้งาน Web Application และได้รับคำแนะนำเกี่ยวกับวิธีการใช้งาน",
        "ขั้นตอนการเข้าร่วมโครงการประกอบด้วย",
      ],
    },
    {
      title: "1. การลงทะเบียนและตั้งค่าข้อมูล",
      sub: true,
      body: ["ผู้วิจัยหรือบุคลากรที่ได้รับมอบหมายจะบันทึกข้อมูลที่จำเป็นสำหรับการติดตามการรักษา เช่น"],
      list: [
        "ข้อมูลพื้นฐานของผู้ป่วย",
        "ข้อมูลการตั้งครรภ์ เช่น อายุครรภ์และกำหนดคลอด",
        "ประเภทของเบาหวาน",
        "รูปแบบการตรวจระดับน้ำตาลที่แพทย์กำหนด",
        "แผนการรักษาและขนาดอินซูลินปัจจุบัน (ถ้ามี)",
      ],
    },
    {
      title: "2. การบันทึกระดับน้ำตาลในเลือด",
      sub: true,
      body: [
        "ท่านจะได้รับคำแนะนำให้ตรวจระดับน้ำตาลปลายนิ้วตามรูปแบบที่แพทย์กำหนด และบันทึกค่าระดับน้ำตาลลงใน Web Application",
        "ข้อมูลที่บันทึกประกอบด้วย",
      ],
      list: [
        "วันที่และเวลาที่ตรวจ",
        "ค่าระดับน้ำตาลในเลือด",
        "ประเภทของการตรวจ เช่น ก่อนอาหาร หรือหลังอาหาร",
        "หมายเหตุเพิ่มเติม (ถ้ามี)",
      ],
    },
    {
      body: [
        "อย่างไรก็ตาม ท่านยังคงต้องตรวจระดับน้ำตาลตามคำแนะนำของแพทย์อย่างสม่ำเสมอ แม้ในวันที่ไม่ได้ใช้งาน Web Application",
      ],
    },
    {
      title: "3. การสื่อสารกับแพทย์",
      sub: true,
      body: [
        "ท่านสามารถใช้ Web Application เป็นช่องทางในการส่งข้อความหรือข้อมูลที่เกี่ยวข้องกับการติดตามระดับน้ำตาลให้แพทย์ได้ตามระบบที่โครงการกำหนด และแพทย์อาจส่งคำแนะนำเกี่ยวกับการดูแลตนเองหรือมีการปรับเปลี่ยนแผนการรักษาผ่าน Web Application โดยอ้างอิงจากข้อมูลระดับน้ำตาลในเลือดที่ท่านได้บันทึกลงใน Web Application",
      ],
    },
    {
      title: "4. การติดตามที่คลินิก",
      sub: true,
      body: [
        "ท่านยังคงต้องมาตรวจติดตามที่คลินิกฝากครรภ์หรือคลินิกเบาหวานตามวันนัดเดิมของแพทย์",
        "การเข้าร่วมโครงการนี้ไม่ได้ทำให้ท่านต้องงดหรือเปลี่ยนแปลงการตรวจรักษาตามมาตรฐานที่ได้รับอยู่เดิม",
      ],
    },
    {
      title: "ขอบเขตและข้อจำกัดของ Web Application",
      list: [
        "Web Application นี้เป็นเครื่องมือสนับสนุนการติดตามการรักษา ไม่ใช่ระบบให้การรักษาอัตโนมัติ และไม่สามารถทดแทนการตรวจรักษาโดยแพทย์ได้",
        "ระบบในระยะเริ่มต้นนี้ยังไม่มีฟังก์ชันแจ้งเตือนระดับน้ำตาลผิดปกติแบบ real-time หรือระบบวิเคราะห์และปรับขนาดอินซูลินโดยอัตโนมัติ ท่านจำเป็นต้องตรวจสอบและส่งข้อมูลตามกำหนดด้วยตนเอง และไม่ควรเข้าใจว่าการบันทึกข้อมูลใน Web Application จะทำให้แพทย์ได้รับทราบข้อมูลทันทีทุกครั้ง",
      ],
    },
    {
      title: "ประโยชน์ที่คาดว่าจะได้รับ",
      body: ["ท่านอาจได้รับประโยชน์จากการเข้าร่วมโครงการ ได้แก่"],
      list: [
        "สามารถบันทึกและติดตามระดับน้ำตาลของตนเองได้อย่างเป็นระบบ",
        "สามารถส่งข้อมูลระดับน้ำตาลให้แพทย์ได้สะดวกขึ้น",
        "สามารถรับคำแนะนำเกี่ยวกับการดูแลตนเองและการรักษาผ่าน Web Application",
        "ช่วยให้แพทย์มีข้อมูลประกอบการประเมินและปรับการรักษาได้สะดวกขึ้น",
      ],
    },
    {
      body: [
        "อย่างไรก็ตาม ผู้เข้าร่วมโครงการอาจไม่ได้รับประโยชน์โดยตรงจากการเข้าร่วมโครงการนี้ และยังไม่มีการรับประกันว่าการใช้งาน Web Application จะทำให้ระดับน้ำตาลดีขึ้นหรือป้องกันภาวะแทรกซ้อนจากการตั้งครรภ์ได้",
      ],
    },
    {
      title: "ทางเลือกอื่นในกรณีที่อาสาสมัครไม่เข้าร่วมในการวิจัย",
      body: [
        "ท่านสามารถเลือกที่จะไม่เข้าร่วมโครงการวิจัยนี้ได้ โดยการเข้าร่วมหรือไม่เข้าร่วมโครงการวิจัยจะไม่มีผลกระทบต่อการตรวจรักษา การให้คำปรึกษา หรือสิทธิในการได้รับบริการทางการแพทย์ตามปกติของท่านและทารกในครรภ์",
        "หากท่านตัดสินใจไม่เข้าร่วมโครงการ ท่านยังคงได้รับการดูแลรักษาโรคเบาหวานขณะตั้งครรภ์ตามแนวทางมาตรฐานของโรงพยาบาลเช่นเดิม ซึ่งรวมถึงการติดตามระดับน้ำตาลในเลือด การให้คำแนะนำด้านโภชนาการ การปรับยาและอินซูลินตามความเหมาะสม ตลอดจนการนัดติดตามการรักษาโดยแพทย์ผู้ให้การรักษา",
        "ท่านสามารถปรึกษาแพทย์ผู้ให้การรักษาเกี่ยวกับแนวทางการดูแลรักษาที่เหมาะสมกับท่านได้ก่อนตัดสินใจเข้าร่วมโครงการวิจัย",
      ],
    },
    {
      title: "ความเสี่ยงหรือความไม่สะดวกที่อาจเกิดขึ้น",
      body: ["การเข้าร่วมโครงการนี้อาจมีความเสี่ยงหรือความไม่สะดวก ได้แก่"],
    },
    {
      title: "1. ความไม่สะดวกในการใช้งาน",
      sub: true,
      body: [
        "ท่านอาจต้องใช้เวลาในการเรียนรู้และบันทึกข้อมูลผ่าน Web Application รวมถึงอาจพบปัญหาการใช้งานจากอุปกรณ์หรือการเชื่อมต่ออินเทอร์เน็ต",
      ],
    },
    {
      title: "2. ความเสี่ยงจากการสื่อสารหรือการติดตามล่าช้า",
      sub: true,
      body: [
        "เนื่องจาก Web Application ในระยะเริ่มต้นไม่มีระบบแจ้งเตือนแบบ real-time การส่งข้อมูลผ่านระบบอาจไม่ได้รับการตรวจสอบทันที ท่านจึงไม่ควรรอการตอบกลับผ่าน Web Application หากมีอาการผิดปกติหรือมีความจำเป็นต้องได้รับการดูแลอย่างเร่งด่วน",
      ],
    },
    {
      title: "3. ความเสี่ยงด้านข้อมูลส่วนบุคคล",
      sub: true,
      body: [
        "ข้อมูลสุขภาพและข้อมูลการตั้งครรภ์ของท่านจะถูกจัดเก็บในระบบเพื่อใช้ในการติดตามการรักษาและดำเนินโครงการ แม้โครงการจะมีมาตรการรักษาความปลอดภัยของข้อมูล แต่ยังอาจมีความเสี่ยงจากการเข้าถึงข้อมูลโดยไม่ได้รับอนุญาตหรือปัญหาทางเทคนิคที่ไม่สามารถคาดการณ์ได้ทั้งหมด",
      ],
    },
    {
      title: "ข้อควรปฏิบัติเมื่อเกิดภาวะผิดปกติ",
      body: [
        "หากท่านมีระดับน้ำตาลต่ำหรือสูงผิดปกติ มีอาการสงสัยภาวะน้ำตาลต่ำ หรือมีอาการผิดปกติระหว่างตั้งครรภ์ เช่น เลือดออกทางช่องคลอด ปวดท้องรุนแรง ลูกดิ้นลดลง หรืออาการอื่นที่แพทย์เคยแจ้งให้เฝ้าระวัง",
        "ท่านควรปฏิบัติตามคำแนะนำที่ได้รับจากแพทย์ และติดต่อโรงพยาบาลหรือเข้ารับการรักษาตามความเหมาะสมทันที ไม่ควรรอให้แพทย์ตอบข้อความผ่าน Web Application ก่อนเข้ารับการรักษา",
      ],
    },
    {
      title: "การเก็บรวบรวมและใช้ข้อมูลส่วนบุคคล",
      body: ["ข้อมูลของท่านที่อาจถูกเก็บรวบรวม ได้แก่"],
      list: [
        "ข้อมูลส่วนบุคคลที่จำเป็นต่อการระบุตัวผู้ป่วย",
        "ข้อมูลสุขภาพและประวัติการรักษาที่เกี่ยวข้อง",
        "ข้อมูลการตั้งครรภ์",
        "ข้อมูลระดับน้ำตาลในเลือด",
        "ข้อมูลแผนการรักษาและการปรับอินซูลิน",
        "ข้อมูลข้อความที่ใช้สื่อสารระหว่างผู้ป่วยและแพทย์ผ่าน Web Application",
        "ข้อมูลการใช้งานระบบที่จำเป็นต่อการพัฒนาและประเมิน application",
      ],
    },
    {
      body: ["ข้อมูลดังกล่าวจะถูกนำไปใช้เพื่อ"],
      list: [
        "สนับสนุนการติดตามและดูแลรักษาผู้ป่วย",
        "ตรวจสอบและประเมินการใช้งาน Web Application",
        "ปรับปรุงระบบให้เหมาะสมกับการดูแลผู้ป่วย",
        "วิเคราะห์ข้อมูลตามวัตถุประสงค์ของโครงการที่ได้รับการอนุมัติจากคณะกรรมการจริยธรรมการวิจัยในมนุษย์",
      ],
    },
    {
      body: [
        "ข้อมูลของท่านจะได้รับการดูแลตามมาตรการรักษาความปลอดภัยและข้อกำหนดด้านการคุ้มครองข้อมูลส่วนบุคคลที่เกี่ยวข้อง การนำข้อมูลไปเผยแพร่ในรายงานหรือผลงานทางวิชาการจะใช้ข้อมูลในลักษณะที่ไม่สามารถระบุตัวบุคคลได้ เว้นแต่จะมีการขอความยินยอมเพิ่มเติมตามความเหมาะสม",
      ],
    },
    {
      title: "การรักษาความลับของข้อมูล",
      list: [
        "ผู้วิจัยและบุคลากรที่เกี่ยวข้องจะรักษาความลับของข้อมูลผู้เข้าร่วมโครงการ",
        "ข้อมูลจะถูกเข้าถึงเฉพาะบุคลากรที่ได้รับอนุญาตและมีความจำเป็นต่อการดำเนินโครงการหรือการดูแลรักษา",
        "ข้อมูลที่นำไปวิเคราะห์หรือเผยแพร่จะถูกจัดทำในลักษณะที่ไม่สามารถระบุตัวบุคคลได้ตามความเหมาะสม",
        "ข้อมูลจะถูกจัดเก็บและเก็บรักษาตามระยะเวลาที่กำหนดไว้ในโครงการและข้อกำหนดของหน่วยงานที่เกี่ยวข้อง",
      ],
    },
    {
      title: "ค่าใช้จ่ายและค่าตอบแทน",
      list: [
        "การเข้าร่วมโครงการนี้ไม่มีค่าใช้จ่ายเพิ่มเติมสำหรับการใช้งาน Web Application",
        "ท่านยังคงรับผิดชอบค่าใช้จ่ายในการตรวจรักษาตามปกติของโรงพยาบาลเช่นเดียวกับการดูแลรักษาที่ได้รับอยู่เดิม",
        "ท่านจะไม่ได้รับค่าตอบแทนเพิ่มเติมจากการเข้าร่วมโครงการนี้",
      ],
    },
    {
      title: "การเข้าร่วมโครงการโดยสมัครใจ",
      body: [
        "การเข้าร่วมโครงการนี้เป็นไปโดยสมัครใจ",
        "ท่านมีสิทธิที่จะปฏิเสธการเข้าร่วมโครงการ หรือถอนตัวจากโครงการเมื่อใดก็ได้ โดยไม่จำเป็นต้องแจ้งเหตุผล",
        "การปฏิเสธหรือถอนตัวจากโครงการจะไม่ส่งผลกระทบต่อ",
      ],
      list: [
        "สิทธิในการรับการรักษา",
        "คุณภาพของการดูแลรักษา",
        "ความสัมพันธ์ระหว่างท่านกับแพทย์หรือบุคลากรทางการแพทย์",
        "สิทธิในการรับบริการจากโรงพยาบาลตามปกติ",
      ],
    },
    {
      body: [
        "หากท่านถอนตัวจากโครงการ ท่านยังคงได้รับการดูแลรักษาตามมาตรฐานเดิม และสามารถกลับมาใช้วิธีการติดตามระดับน้ำตาลแบบเดิม เช่น การจดบันทึกในสมุดและการติดตามทางโทรศัพท์ ตามที่แพทย์เห็นสมควร",
        "ข้อมูลที่เก็บรวบรวมไปแล้วก่อนการถอนตัวอาจยังคงถูกเก็บรักษาหรือใช้ตามที่ระบุไว้ในโครงการและได้รับอนุมัติจากคณะกรรมการจริยธรรมการวิจัยในมนุษย์ รวมถึงตามข้อกำหนดด้านการคุ้มครองข้อมูลส่วนบุคคลที่เกี่ยวข้อง",
      ],
    },
    {
      title: "ข้อปฏิบัติในการใช้ Glumate",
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
      title: "Purpose of the project",
      body: [
        "This project develops and trials a web application that supports the care of people with diabetes during pregnancy. It aims to:",
      ],
      list: [
        "Help patients record their self-tested blood glucose in an organized way",
        "Let patients send their glucose reports to the doctor through the web application",
        "Make it easier for doctors to review glucose data and follow how well each patient's glucose is controlled",
        "Support communication between patients and doctors about glucose monitoring and changes to the treatment plan",
        "Assess how easy the web application is to use and how suitable it is for real use in the care of diabetes during pregnancy",
      ],
    },
    {
      title: "What taking part involves",
      body: [
        "If you agree to take part, you will be registered to use the web application and shown how to use it.",
        "Taking part involves these steps:",
      ],
    },
    {
      title: "1. Registration and setup",
      sub: true,
      body: ["A researcher or an assigned staff member will record the information needed to follow your treatment, such as:"],
      list: [
        "Your basic details",
        "Your pregnancy details, such as weeks of pregnancy and due date",
        "Your type of diabetes",
        "The glucose testing schedule your doctor has set",
        "Your treatment plan and current insulin dose (if any)",
      ],
    },
    {
      title: "2. Recording blood glucose",
      sub: true,
      body: [
        "You will be asked to test your fingertip glucose on the schedule your doctor sets and to record the values in the web application.",
        "Each record includes:",
      ],
      list: [
        "The date and time of the test",
        "The blood glucose value",
        "The kind of test, such as before or after a meal",
        "Any extra notes (optional)",
      ],
    },
    {
      body: [
        "You must still test your glucose regularly as your doctor advises, even on days you don't use the web application.",
      ],
    },
    {
      title: "3. Communicating with your doctor",
      sub: true,
      body: [
        "You can use the web application to send messages or information about your glucose monitoring to your doctor, as the project's system allows. Your doctor may send advice on self-care or changes to your treatment plan through the web application, based on the glucose values you have recorded in it.",
      ],
    },
    {
      title: "4. Clinic follow-up",
      sub: true,
      body: [
        "You must still come to your antenatal or diabetes clinic on the appointment dates your doctor has set.",
        "Taking part does not mean you stop or change any of the standard care you already receive.",
      ],
    },
    {
      title: "Scope and limits of the web application",
      list: [
        "The web application supports follow-up of your treatment. It doesn't treat you automatically and can't replace care from a doctor.",
        "In this early stage there are no real-time alerts for abnormal glucose and no automatic analysis or insulin dose adjustment. You need to check and send your data on schedule yourself, and you shouldn't assume your doctor sees every record as soon as you save it.",
      ],
    },
    {
      title: "Expected benefits",
      body: ["You may benefit from taking part by being able to:"],
      list: [
        "Record and follow your own glucose in an organized way",
        "Send your glucose data to your doctor more easily",
        "Receive advice on self-care and treatment through the web application",
        "Give your doctor information that makes it easier to assess and adjust your treatment",
      ],
    },
    {
      body: [
        "However, you may not benefit directly from taking part, and there is no guarantee that using the web application will improve your glucose or prevent pregnancy complications.",
      ],
    },
    {
      title: "Other options if you don't take part",
      body: [
        "You may choose not to take part in this research. Whether you take part or not has no effect on your treatment, counselling or right to normal medical services, for you or your baby.",
        "If you decide not to take part, you will still receive care for diabetes in pregnancy under the hospital's standard guidelines, including glucose monitoring, nutrition advice, adjustment of medicines and insulin as appropriate, and follow-up appointments with your doctor.",
        "You can talk with your doctor about the care that suits you before deciding whether to take part.",
      ],
    },
    {
      title: "Possible risks or inconvenience",
      body: ["Taking part may involve these risks or inconveniences:"],
    },
    {
      title: "1. Inconvenience of use",
      sub: true,
      body: [
        "You may need time to learn the web application and record data in it, and you may have problems with your device or internet connection.",
      ],
    },
    {
      title: "2. Delayed communication or follow-up",
      sub: true,
      body: [
        "Because the web application has no real-time alerts at this early stage, data you send may not be reviewed straight away. Don't wait for a reply through the web application if you feel unwell or need urgent care.",
      ],
    },
    {
      title: "3. Personal data risks",
      sub: true,
      body: [
        "Your health and pregnancy data will be stored in the system to follow your treatment and run the project. The project has data security measures, but there is still a risk of unauthorized access or technical problems that can't all be foreseen.",
      ],
    },
    {
      title: "What to do if something is wrong",
      body: [
        "If your glucose is abnormally low or high, you suspect low blood sugar, or you have warning signs in pregnancy such as vaginal bleeding, severe abdominal pain, fewer baby movements, or other symptoms your doctor told you to watch for:",
        "Follow your doctor's advice and contact the hospital or get care straight away. Don't wait for your doctor to answer a message in the web application before getting care.",
      ],
    },
    {
      title: "Collection and use of personal data",
      body: ["The data about you that may be collected includes:"],
      list: [
        "Personal details needed to identify you",
        "Relevant health and treatment history",
        "Pregnancy details",
        "Blood glucose values",
        "Your treatment plan and insulin adjustments",
        "Messages between you and your doctor in the web application",
        "Usage data needed to develop and evaluate the application",
      ],
    },
    {
      body: ["This data will be used to:"],
      list: [
        "Support your follow-up and care",
        "Review and evaluate use of the web application",
        "Improve the system for patient care",
        "Analyze data for the project's purposes as approved by the Human Research Ethics Committee",
      ],
    },
    {
      body: [
        "Your data will be handled under the relevant security measures and personal data protection rules. Any use in reports or academic work will not identify you, unless further consent is asked for as appropriate.",
      ],
    },
    {
      title: "Confidentiality",
      list: [
        "The researchers and staff involved will keep participants' data confidential.",
        "Only authorized staff who need the data to run the project or provide care can access it.",
        "Data that is analyzed or published will, as appropriate, not identify any individual.",
        "Data will be stored and kept for the period set in the project and by the relevant institutions' rules.",
      ],
    },
    {
      title: "Costs and compensation",
      list: [
        "There is no extra cost for using the web application.",
        "You still pay for your normal hospital care, as you do now.",
        "You will not receive any payment for taking part.",
      ],
    },
    {
      title: "Voluntary participation",
      body: [
        "Taking part in this project is voluntary.",
        "You have the right to refuse or to withdraw from the project at any time, without giving a reason.",
        "Refusing or withdrawing will not affect:",
      ],
      list: [
        "Your right to treatment",
        "The quality of your care",
        "Your relationship with your doctor or other healthcare staff",
        "Your right to normal hospital services",
      ],
    },
    {
      body: [
        "If you withdraw, you will still receive standard care and can go back to your earlier way of tracking glucose, such as a paper logbook and phone follow-up, as your doctor sees fit.",
        "Data collected before you withdraw may still be kept or used as set out in the project and approved by the Human Research Ethics Committee, and under the relevant personal data protection rules.",
      ],
    },
    {
      title: "Rules for using Glumate",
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

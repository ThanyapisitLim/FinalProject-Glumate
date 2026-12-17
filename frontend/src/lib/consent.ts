/**
 * Research information sheet and consent, shown once after the patient fills in the register form.
 * Thai is the hospital's wording ("ข้อความสำหรับหน้า Web Application.docx"); English is a translation of it.
 */
export type ConsentSection = { title: string; body?: string[]; list?: string[]; after?: string[] };

export type ConsentText = {
  title: string;
  project: string;
  site: string;
  intro: string;
  sections: ConsentSection[];
  agreeTitle: string;
  agreePrompt: string;
  /** All three must be ticked to join. */
  agree: [string, string, string];
  futureTitle: string;
  futureYes: string;
  futureNo: string;
  futureNote: string;
  confirmNote: string;
};

/** Project lead's phone, shown under "การติดต่อสอบถาม" once the hospital gives it (left blank in the document). */
export const CONSENT_CONTACT_PHONE = "";

export const CONSENT: { th: ConsentText; en: ConsentText } = {
  th: {
    title: "เอกสารชี้แจงและขอความยินยอมเข้าร่วมโครงการวิจัย",
    project:
      "โครงการพัฒนาและทดลองใช้งาน Web Application เพื่อสนับสนุนการติดตามและดูแลผู้ป่วยเบาหวานในขณะตั้งครรภ์",
    site: "สถานที่ดำเนินโครงการ: ศูนย์การแพทย์ปัญญานันทภิกขุ ชลประทาน มหาวิทยาลัยศรีนครินทรวิโรฒ",
    intro: "ก่อนเริ่มใช้งาน ขอให้ท่านอ่านข้อมูลสำคัญเกี่ยวกับโครงการนี้ เพื่อประกอบการตัดสินใจเข้าร่วมโดยสมัครใจ",
    sections: [
      {
        title: "1. วัตถุประสงค์ของโครงการ",
        body: [
          "โครงการนี้จัดทำขึ้นเพื่อพัฒนาและประเมินความสะดวกในการใช้งาน Web Application สำหรับช่วยติดตามระดับน้ำตาลในเลือดของหญิงตั้งครรภ์ที่เป็นเบาหวาน ช่วยให้ผู้ป่วยส่งข้อมูลระดับน้ำตาลและสื่อสารกับแพทย์ได้สะดวกขึ้น รวมถึงช่วยให้แพทย์ติดตามและประเมินการควบคุมระดับน้ำตาลได้อย่างเป็นระบบ",
        ],
      },
      {
        title: "2. ท่านจะต้องทำอะไรบ้าง?",
        body: [
          "หากท่านยินยอมเข้าร่วมโครงการ ท่านจะได้รับบัญชีสำหรับเข้าใช้งาน และคำแนะนำการใช้งาน โดยท่านจะต้อง",
        ],
        list: [
          "บันทึกข้อมูลระดับน้ำตาลในเลือดตามรูปแบบที่แพทย์กำหนด",
          "ส่งข้อมูลระดับน้ำตาลให้แพทย์ผ่าน Web Application",
          "ใช้ระบบสื่อสารกับแพทย์เกี่ยวกับการติดตามระดับน้ำตาลและการดูแลรักษา",
          "ใช้งานระบบและให้ความคิดเห็นเกี่ยวกับความสะดวกหรือปัญหาที่พบ เพื่อนำไปประเมินและพัฒนาระบบ",
        ],
        after: ["ท่านยังคงต้องมาตรวจติดตามที่คลินิกตามนัด และปฏิบัติตามคำแนะนำของแพทย์เช่นเดิม"],
      },
      {
        title: "3. ข้อจำกัดและข้อควรระวัง",
        list: [
          "Web Application เป็นเพียงเครื่องมือช่วยติดตามการรักษา ไม่สามารถทดแทนการตรวจรักษาโดยแพทย์ได้",
          "ระบบยังไม่มีการแจ้งเตือนระดับน้ำตาลผิดปกติแบบทันที (Real-time) และไม่มีระบบปรับขนาดอินซูลินโดยอัตโนมัติ",
          "การบันทึกข้อมูลไม่ได้หมายความว่าแพทย์จะได้รับทราบหรือตรวจสอบข้อมูลทันทีทุกครั้ง",
          "หากมีอาการผิดปกติ เช่น น้ำตาลต่ำหรือสูงผิดปกติ มีเลือดออกทางช่องคลอด ปวดท้องรุนแรง หรือลูกดิ้นลดลง ควรติดต่อโรงพยาบาลหรือเข้ารับการรักษาทันที ไม่ควรรอการตอบกลับผ่าน Web Application",
        ],
      },
      {
        title: "4. การเก็บรวบรวมและใช้ข้อมูล",
        body: [
          "โครงการจะเก็บข้อมูลที่จำเป็น เช่น ข้อมูลพื้นฐาน ข้อมูลการตั้งครรภ์ ประวัติการรักษา ระดับน้ำตาลในเลือด แผนการรักษาและการใช้อินซูลิน ข้อความที่สื่อสารกับแพทย์ และข้อมูลการใช้งานระบบ",
          "ข้อมูลจะถูกใช้เพื่อสนับสนุนการติดตามรักษา ประเมินความสะดวกในการใช้งาน และพัฒนาปรับปรุง Web Application รวมถึงการวิเคราะห์ตามวัตถุประสงค์การวิจัยที่ได้รับอนุมัติ ข้อมูลที่จะนำเสนอหรือเผยแพร่ทางวิชาการจะจัดทำในลักษณะที่ไม่สามารถระบุตัวบุคคลได้ตามความเหมาะสม",
          "ข้อมูลของท่านจะถูกเก็บรักษาเป็นความลับ และเข้าถึงได้เฉพาะผู้ที่ได้รับอนุญาตและมีความจำเป็นต่อการดำเนินโครงการหรือการดูแลรักษา",
        ],
      },
      {
        title: "5. ประโยชน์และความเสี่ยงที่อาจเกิดขึ้น",
        body: [
          "ท่านอาจได้รับความสะดวกในการบันทึกและส่งข้อมูลระดับน้ำตาลให้แพทย์ แต่ไม่รับประกันว่าการใช้ระบบจะทำให้ระดับน้ำตาลดีขึ้นหรือป้องกันภาวะแทรกซ้อนได้",
          "ความเสี่ยงที่อาจเกิดขึ้น ได้แก่ ความไม่สะดวกในการเรียนรู้หรือใช้งาน ปัญหาการเชื่อมต่ออินเทอร์เน็ต ความล่าช้าในการสื่อสาร และความเสี่ยงด้านความปลอดภัยของข้อมูลส่วนบุคคล",
        ],
      },
      {
        title: "6. สิทธิของท่านในการเข้าร่วมโครงการ",
        body: [
          "การเข้าร่วมโครงการนี้เป็นไปโดยสมัครใจ ท่านสามารถปฏิเสธหรือถอนตัวได้ทุกเมื่อ โดยไม่จำเป็นต้องแจ้งเหตุผล และจะไม่มีผลกระทบต่อสิทธิ คุณภาพ หรือการรักษาพยาบาลที่ท่านและทารกในครรภ์จะได้รับ",
          "หากท่านไม่เข้าร่วมโครงการ ท่านยังคงได้รับการดูแลรักษาเบาหวานขณะตั้งครรภ์ตามมาตรฐานเดิมของโรงพยาบาล",
        ],
      },
      {
        title: "7. การติดต่อสอบถาม",
        body: ["หากมีข้อสงสัยเกี่ยวกับโครงการ สามารถติดต่อ", "หัวหน้าโครงการ: แพทย์หญิงอัครภา จุฬคุปต์"],
      },
    ],
    agreeTitle: "การให้ความยินยอมเข้าร่วมโครงการ",
    agreePrompt: "โปรดอ่านและทำเครื่องหมายในช่องด้านล่างก่อนดำเนินการต่อ",
    agree: [
      "ข้าพเจ้าได้อ่านและเข้าใจข้อมูลเกี่ยวกับโครงการ วัตถุประสงค์ ขั้นตอน ประโยชน์ ความเสี่ยง และข้อจำกัดของ Web Application แล้ว และมีโอกาสสอบถามข้อสงสัยจนเข้าใจดีแล้ว",
      "ข้าพเจ้าทราบว่าการเข้าร่วมโครงการเป็นไปโดยสมัครใจ สามารถปฏิเสธหรือถอนตัวได้ทุกเมื่อ โดยไม่มีผลกระทบต่อการรักษาพยาบาลตามปกติ",
      "ข้าพเจ้ายินยอมให้เก็บรวบรวมและใช้ข้อมูลส่วนบุคคลและข้อมูลสุขภาพที่จำเป็น เพื่อดำเนินโครงการตามที่ได้ชี้แจงไว้ข้างต้น",
    ],
    futureTitle: "การยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต",
    futureYes:
      "ข้าพเจ้ายินยอมให้ผู้วิจัยเก็บรักษาข้อมูลจากโครงการนี้ในรูปแบบที่ไม่สามารถระบุตัวบุคคลได้ เพื่อนำไปวิเคราะห์หรือต่อยอดในการศึกษาวิจัยอื่นที่เกี่ยวข้องกับการดูแลผู้ป่วยเบาหวานขณะตั้งครรภ์ในอนาคต โดยต้องผ่านการพิจารณาและได้รับอนุมัติจากคณะกรรมการจริยธรรมการวิจัยในมนุษย์ตามข้อกำหนดที่เกี่ยวข้อง",
    futureNo: "ข้าพเจ้าไม่ยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต",
    futureNote:
      "การเลือกไม่ยินยอมให้ใช้ข้อมูลเพื่อการศึกษาในอนาคต จะไม่มีผลต่อการเข้าร่วมโครงการหลักหรือการรักษาพยาบาลตามปกติของท่าน",
    confirmNote: "เมื่อท่านกดยืนยัน ท่านรับรองว่าได้อ่านและเข้าใจข้อมูลข้างต้น และสมัครใจเข้าร่วมโครงการวิจัยนี้",
  },
  en: {
    title: "Research information sheet and consent form",
    project:
      "Development and trial of a web application to support the follow-up and care of patients with diabetes in pregnancy",
    site: "Study site: Panyananthaphikkhu Chonprathan Medical Center, Srinakharinwirot University",
    intro:
      "Before you start, please read this important information about the project so you can decide freely whether to take part.",
    sections: [
      {
        title: "1. Purpose of the project",
        body: [
          "This project develops a web application that helps pregnant women with diabetes track their blood sugar, and evaluates how easy it is to use. It makes it easier for patients to send their blood sugar results and talk with their doctor, and helps doctors follow and assess blood sugar control systematically.",
        ],
      },
      {
        title: "2. What will you be asked to do?",
        body: ["If you agree to take part, you will get an account and instructions for using the app. You will be asked to:"],
        list: [
          "Record your blood sugar following the schedule your doctor sets",
          "Send your blood sugar results to your doctor through the web application",
          "Use the app to talk with your doctor about blood sugar follow-up and your care",
          "Use the app and give feedback on what is easy or what problems you find, so the system can be evaluated and improved",
        ],
        after: ["You still need to come to your clinic appointments and follow your doctor's advice as usual."],
      },
      {
        title: "3. Limitations and precautions",
        list: [
          "The web application is only a tool to help follow your treatment. It does not replace examination and treatment by a doctor.",
          "The app does not yet send real-time alerts for abnormal blood sugar, and does not adjust insulin doses automatically.",
          "Recording a result does not mean your doctor will see or review it right away every time.",
          "If you have warning signs, such as very low or very high blood sugar, vaginal bleeding, severe abdominal pain or the baby moving less, contact the hospital or get care immediately. Do not wait for a reply in the app.",
        ],
      },
      {
        title: "4. Collection and use of data",
        body: [
          "The project collects the data it needs, such as basic details, pregnancy information, treatment history, blood sugar levels, treatment plan and insulin use, messages with your doctor, and how you use the app.",
          "The data is used to support your follow-up care, evaluate how easy the app is to use and improve it, and for analysis under the approved research objectives. Anything presented or published academically will be prepared so that you cannot be identified, as appropriate.",
          "Your data is kept confidential and can only be accessed by authorized people who need it to run the project or care for you.",
        ],
      },
      {
        title: "5. Possible benefits and risks",
        body: [
          "You may find it easier to record and send your blood sugar results to your doctor, but there is no guarantee that using the app will improve your blood sugar or prevent complications.",
          "Possible risks include difficulty learning or using the app, internet connection problems, delays in communication, and risks to the security of your personal data.",
        ],
      },
      {
        title: "6. Your rights as a participant",
        body: [
          "Taking part is voluntary. You can decline or withdraw at any time without giving a reason, and this will not affect the rights, quality of care or treatment that you and your unborn baby receive.",
          "If you do not take part, you will still receive the hospital's standard care for diabetes in pregnancy.",
        ],
      },
      {
        title: "7. Contact",
        body: ["If you have questions about the project, please contact", "Project lead: Dr. Akkarapa Chulakupt"],
      },
    ],
    agreeTitle: "Consent to take part",
    agreePrompt: "Please read and tick the boxes below before continuing.",
    agree: [
      "I have read and understood the information about the project, its purpose, procedures, benefits, risks and the limitations of the web application, and I have had the chance to ask questions until I understood.",
      "I understand that taking part is voluntary and that I can decline or withdraw at any time without affecting my usual medical care.",
      "I consent to the collection and use of the personal and health data needed to carry out the project as explained above.",
    ],
    futureTitle: "Consent to use data in future studies",
    futureYes:
      "I consent to the researchers keeping data from this project in a form that cannot identify me, to analyze or build on in other future research on the care of patients with diabetes in pregnancy, subject to review and approval by the human research ethics committee under the relevant regulations.",
    futureNo: "I do not consent to my data being used in future studies.",
    futureNote:
      "Choosing not to allow your data to be used in future studies will not affect your participation in the main project or your usual medical care.",
    confirmNote:
      "By pressing confirm, you certify that you have read and understood the information above and are voluntarily taking part in this research project.",
  },
};

/**
 * PREVIEW ONLY — fictional patients for trying the doctor dashboard before its API exists.
 * Names, HNs and messages are made up (handoff §9). Dates are relative to today so "วันนี้" always works.
 * นภัส's readings follow the values in the design (ui/doctor/3.1).
 */
import { addDays, toIsoDate } from "../format";
import type { Meal, TestType, Threshold } from "../glucose";
import type { DiabetesType } from "../patient";
import type {
  DoctorData,
  DoctorMessage,
  DoctorPatient,
  DoctorPlan,
  DoctorPrescription,
  DoctorReading,
  RxItem,
} from "./data";

const ROTATION: TestType[] = ["pre", "pp1h", "pp2h"];
const MEALS: Meal[] = ["breakfast", "lunch", "dinner"];
const THRESHOLDS: Record<TestType, Threshold> = {
  pre: { min: 60, max: 95, maxInclusive: true },
  pp1h: { min: 60, max: 140, maxInclusive: false },
  pp2h: { min: 60, max: 120, maxInclusive: false },
};
const MEAL_TIMES: Record<Meal, string> = { breakfast: "07:00", lunch: "12:00", dinner: "17:30" };
const DOCTOR = "พญ.ศิริพร";

export const INSULINS = [
  { insulin: "Humulin N", kind: "NPH · ออกฤทธิ์ปานกลาง" },
  { insulin: "Actrapid", kind: "Regular insulin · ออกฤทธิ์สั้น" },
  { insulin: "NovoRapid", kind: "Insulin aspart · ออกฤทธิ์เร็ว" },
  { insulin: "Humalog", kind: "Insulin lispro · ออกฤทธิ์เร็ว" },
  { insulin: "Levemir", kind: "Insulin detemir · ออกฤทธิ์ยาว" },
  { insulin: "Lantus", kind: "Insulin glargine · ออกฤทธิ์ยาว" },
] as const;

export const INJECT_TIMES = [
  "ก่อนอาหารเช้า 07:00",
  "ก่อนอาหารกลางวัน 11:30",
  "ก่อนอาหารเย็น 17:00",
  "ก่อนนอน 21:00",
] as const;

export const INJECT_SITES = ["หน้าท้อง", "ต้นแขน", "ต้นขา", "สะโพก"] as const;

const kindOf = (insulin: string) => INSULINS.find((i) => i.insulin === insulin)?.kind ?? "";

const item = (insulin: string, doseUnits: number, injectTime: string): RxItem => ({
  insulin,
  kind: kindOf(insulin),
  doseUnits,
  injectTime,
  injectSite: "หน้าท้อง",
});

/** Small deterministic PRNG so the generated patients look the same on every load. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Reading time = meal time + test offset, give or take a few minutes. */
function readingTime(meal: Meal, type: TestType, jitter: number) {
  const [h, m] = MEAL_TIMES[meal].split(":").map(Number);
  const total = h * 60 + m + { pre: 0, pp1h: 60, pp2h: 120 }[type] + Math.round(jitter * 20) - 10;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

type Base = {
  hn: string;
  firstName: string;
  lastName: string;
  age: number;
  diabetesType: DiabetesType;
  ga: [number, number];
  /** days ago */
  diagnosed: number;
  followUp: number;
  lastReading: number;
  prepreg: number;
  gain: number;
};

export function seed(now: Date): DoctorData {
  const iso = (daysFromToday: number) => toIsoDate(addDays(now, daysFromToday));
  const at = (daysFromToday: number, hhmm: string) => {
    const d = addDays(now, daysFromToday);
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).toISOString();
  };
  /** Only times that have already happened today. */
  const past = (msgs: DoctorMessage[]) => msgs.filter((m) => new Date(m.at) <= now);

  let ids = 0;
  const id = (prefix: string) => `${prefix}-${++ids}`;

  const plan = (startDaysAgo: number): DoctorPlan => ({
    effectiveFrom: iso(-startDaysAgo),
    mode: "rotate",
    rotation: ROTATION,
    mealTimes: MEAL_TIMES,
    thresholds: THRESHOLDS,
  });

  function patient(
    b: Base,
    extra: Pick<DoctorPatient, "readings" | "prescriptions" | "messages" | "plans">,
  ): DoctorPatient {
    const gaDays = b.ga[0] * 7 + b.ga[1];
    return {
      id: b.hn,
      hn: b.hn,
      firstName: b.firstName,
      lastName: b.lastName,
      age: b.age,
      diabetesType: b.diabetesType,
      edd: iso(280 - gaDays),
      diagnosedAt: iso(-b.diagnosed),
      prepregWeightKg: b.prepreg,
      weightKg: Math.round((b.prepreg + b.gain) * 10) / 10,
      lastFollowUp: iso(-b.followUp),
      ...extra,
    };
  }

  /** Readings for every scheduled slot from the plan start until `lastReading` days ago. */
  function generated(b: Base, planStart: number, level: number, seedNo: number): DoctorReading[] {
    const rand = rng(seedNo);
    const out: DoctorReading[] = [];
    for (let ago = planStart; ago >= b.lastReading; ago--) {
      const type = ROTATION[(planStart - ago) % 3];
      for (const meal of MEALS) {
        if (ago === 0 && readingTime(meal, type, 0.5) > `${String(now.getHours()).padStart(2, "0")}:00`) continue;
        const base = { pre: 88, pp1h: 128, pp2h: 112 }[type];
        out.push({
          id: id("r"),
          date: iso(-ago),
          meal,
          testType: type,
          time: readingTime(meal, type, rand()),
          value: Math.round(base + level + (rand() - 0.45) * 30),
        });
      }
    }
    return out;
  }

  // --- นภัส: matches the design ---
  const napat: Base = {
    hn: "6701234",
    firstName: "นภัส",
    lastName: "ใจงาม",
    age: 31,
    diabetesType: "gdm_a2",
    ga: [30, 2],
    diagnosed: 51,
    followUp: 2,
    lastReading: 0,
    prepreg: 62,
    gain: 6.4,
  };
  // days ago → [breakfast, lunch, dinner]; null = not recorded
  const napatValues: (number | null)[][] = [
    [88, null, null],
    [131, 106, 128],
    [122, 159, 145],
    [111, 92, 95],
    [125, 157, 137],
    [117, 151, 163],
    [91, 95, 101],
    [137, 151, 126],
    [114, 140, 135],
    [104, 97, 109],
    [136, 169, 149],
    [121, 177, 126],
    [97, 105, 108],
    [162, 105, 135],
    [134, 110, 147],
    [107, 99, 103],
  ];
  const napatStart = napatValues.length - 1;
  const napatRand = rng(7);
  const napatReadings: DoctorReading[] = napatValues.flatMap((vals, ago) => {
    const type = ROTATION[(napatStart - ago) % 3];
    return vals.flatMap((value, i) =>
      value === null
        ? []
        : [{ id: id("r"), date: iso(-ago), meal: MEALS[i], testType: type, time: readingTime(MEALS[i], type, napatRand()), value }],
    );
  });
  const napatRx: DoctorPrescription[] = [
    {
      id: id("rx"),
      doctor: DOCTOR,
      prescribedAt: at(-2, "14:30"),
      effectiveFrom: iso(0),
      items: [item("Humulin N", 10, "ก่อนนอน 21:00"), item("Actrapid", 4, "ก่อนอาหารเช้า 07:00")],
      note: "ฉีดก่อนนอนทุกคืน เวลาเดิม",
    },
    {
      id: id("rx"),
      doctor: DOCTOR,
      prescribedAt: at(-21, "10:15"),
      effectiveFrom: iso(-21),
      items: [item("Humulin N", 8, "ก่อนนอน 21:00"), item("Actrapid", 4, "ก่อนอาหารเช้า 07:00")],
      note: "",
    },
    {
      id: id("rx"),
      doctor: DOCTOR,
      prescribedAt: at(-35, "11:00"),
      effectiveFrom: iso(-35),
      items: [item("Humulin N", 8, "ก่อนนอน 21:00")],
      note: "เริ่มยาหลังคุมอาหาร 2 สัปดาห์แล้วยังไม่ถึงเป้า",
    },
  ];
  const napatMsgs: DoctorMessage[] = [
    { id: id("m"), sender: "system", at: at(-2, "14:35"), subject: "", body: "ส่งคำสั่งยาใหม่ให้ผู้ป่วย · Humulin N 10 ยูนิต ก่อนนอน", photos: [], readAt: null },
    { id: id("m"), sender: "patient", at: at(-1, "14:20"), subject: "ค่าหลังมื้อกลางวันสูงทุกวัน", body: "กินข้าว 1 ทัพพี แต่ยังเกิน 150 ค่ะ", photos: ["", ""], readAt: at(-1, "17:00") },
    { id: id("m"), sender: "doctor", at: at(-1, "17:05"), subject: "ปรับมื้อกลางวัน", body: "ลองเปลี่ยนชาเย็นเป็นน้ำเปล่า และลดข้าวเหลือครึ่งทัพพีนะคะ", photos: [], readAt: null },
    { id: id("m"), sender: "patient", at: at(0, "08:10"), subject: "ค่าก่อนอาหารเช้ายังเกิน 95", body: "ค่าเช้าเมื่อวาน 111 ค่ะ ต้องทำอะไรเพิ่มไหมคะ", photos: [""], readAt: null },
  ];

  // --- others: generated readings ---
  const others: { b: Base; level: number; rx: RxItem[]; msgs: DoctorMessage[] }[] = [
    {
      b: { hn: "6705120", firstName: "ณัฐธิดา", lastName: "มีสุข", age: 29, diabetesType: "gdm_a2", ga: [35, 3], diagnosed: 70, followUp: 1, lastReading: 0, prepreg: 55, gain: 9.2 },
      level: 4,
      rx: [item("Humulin N", 14, "ก่อนนอน 21:00")],
      msgs: [
        { id: id("m"), sender: "patient", at: at(-2, "10:20"), subject: "ลืมฉีดยาก่อนนอนเมื่อคืน", body: "ต้องฉีดเพิ่มตอนเช้าไหมคะ", photos: [], readAt: at(-2, "11:00") },
        { id: id("m"), sender: "doctor", at: at(-2, "11:02"), subject: "", body: "ไม่ต้องฉีดชดเชยนะคะ คืนนี้ฉีดตามปกติ", photos: [], readAt: null },
      ],
    },
    {
      b: { hn: "6703302", firstName: "พิมพ์ชนก", lastName: "แสงทอง", age: 34, diabetesType: "gdm_a2", ga: [33, 1], diagnosed: 60, followUp: 7, lastReading: 5, prepreg: 58, gain: 8.1 },
      level: 8,
      rx: [item("Humulin N", 6, "ก่อนนอน 21:00")],
      msgs: [
        { id: id("m"), sender: "patient", at: at(-1, "19:40"), subject: "ลืมเครื่องตรวจไว้ที่บ้านแม่", body: "จะได้เครื่องคืนพรุ่งนี้ค่ะ", photos: [], readAt: at(-1, "20:00") },
        { id: id("m"), sender: "doctor", at: at(-1, "20:05"), subject: "", body: "ไม่เป็นไรค่ะ ได้เครื่องคืนแล้วตรวจต่อตามตารางนะคะ", photos: [], readAt: null },
      ],
    },
    {
      b: { hn: "6704015", firstName: "อรอุมา", lastName: "ศรีสุข", age: 36, diabetesType: "type2", ga: [26, 0], diagnosed: 120, followUp: 3, lastReading: 0, prepreg: 71, gain: 5.0 },
      level: 6,
      rx: [
        item("Actrapid", 6, "ก่อนอาหารเช้า 07:00"),
        item("Actrapid", 6, "ก่อนอาหารกลางวัน 11:30"),
        item("Actrapid", 6, "ก่อนอาหารเย็น 17:00"),
        item("Humulin N", 12, "ก่อนนอน 21:00"),
      ],
      msgs: [
        { id: id("m"), sender: "patient", at: at(-3, "09:15"), subject: "ฉีดยาแล้วมีรอยช้ำ", body: "ช้ำตรงหน้าท้องค่ะ ปกติไหมคะ", photos: [""], readAt: at(-3, "10:00") },
        { id: id("m"), sender: "doctor", at: at(-3, "10:12"), subject: "", body: "เปลี่ยนตำแหน่งฉีดวนรอบสะดือนะคะ", photos: [], readAt: null },
      ],
    },
    {
      b: { hn: "6705906", firstName: "วรรณา", lastName: "ปัญญาดี", age: 27, diabetesType: "type1", ga: [24, 6], diagnosed: 200, followUp: 2, lastReading: 6, prepreg: 50, gain: 4.3 },
      level: 2,
      rx: [
        item("Actrapid", 4, "ก่อนอาหารเช้า 07:00"),
        item("Actrapid", 6, "ก่อนอาหารกลางวัน 11:30"),
        item("Actrapid", 6, "ก่อนอาหารเย็น 17:00"),
        item("Humulin N", 10, "ก่อนนอน 21:00"),
      ],
      msgs: [
        { id: id("m"), sender: "patient", at: at(0, "07:45"), subject: "เครื่องวัดค่าต่ำ", body: "วัดได้ 58 ค่ะ ลองวัดซ้ำได้ 60", photos: [], readAt: null },
        { id: id("m"), sender: "patient", at: at(0, "09:02"), subject: "น้ำตาลต่ำตอนเช้า รู้สึกใจสั่น", body: "เช้านี้วัดได้ 58 ค่ะ กินน้ำหวานไปแล้ว ตอนนี้ 92", photos: [], readAt: null },
      ],
    },
    {
      b: { hn: "6706233", firstName: "ปวีณา", lastName: "รุ่งเรือง", age: 32, diabetesType: "gdm_a1", ga: [29, 0], diagnosed: 30, followUp: 5, lastReading: 0, prepreg: 60, gain: 6.0 },
      level: -4,
      rx: [],
      msgs: [
        { id: id("m"), sender: "patient", at: at(-5, "12:30"), subject: "กินผลไม้อะไรได้บ้าง", body: "อยากกินผลไม้หลังอาหารค่ะ", photos: [], readAt: at(-5, "13:00") },
        { id: id("m"), sender: "doctor", at: at(-5, "13:10"), subject: "", body: "ฝรั่ง ส้ม แอปเปิ้ล ครั้งละ 1 ส่วนค่ะ", photos: [], readAt: null },
      ],
    },
    {
      b: { hn: "6702871", firstName: "ศิริลักษณ์", lastName: "ทองดี", age: 30, diabetesType: "gdm_a1", ga: [28, 5], diagnosed: 28, followUp: 4, lastReading: 1, prepreg: 57, gain: 5.6 },
      level: -6,
      rx: [],
      msgs: [],
    },
    {
      b: { hn: "6704488", firstName: "กมลชนก", lastName: "วงศ์ใหญ่", age: 35, diabetesType: "gdm_a1", ga: [31, 4], diagnosed: 40, followUp: 9, lastReading: 2, prepreg: 64, gain: 7.7 },
      level: -2,
      rx: [],
      msgs: [],
    },
  ];

  const patients: DoctorPatient[] = [
    patient(napat, { plans: [plan(napatStart)], readings: napatReadings, prescriptions: napatRx, messages: past(napatMsgs) }),
    ...others.map(({ b, level, rx, msgs }, i) => {
      const start = Math.min(b.diagnosed - 1, 27);
      const readings = generated(b, start, level, i + 11);
      // วรรณา's last reading was the low one she wrote about.
      if (b.hn === "6705906") {
        const last = readings.filter((r) => r.date === iso(-b.lastReading)).at(-1);
        if (last) last.value = 58;
      }
      return patient(b, {
        plans: [plan(start)],
        readings,
        prescriptions: rx.length
          ? [{ id: id("rx"), doctor: DOCTOR, prescribedAt: at(-14, "10:30"), effectiveFrom: iso(-14), items: rx, note: "" }]
          : [],
        messages: past(msgs),
      });
    }),
  ];

  // Added by the clinic this morning; she is in the room now and has just asked for her first-time code.
  const newcomer = { hn: "6707015", phone: "0891234567", addedAt: at(0, "08:30") };
  const linkRequests: DoctorData["linkRequests"] = [
    {
      patientId: newcomer.hn,
      hn: newcomer.hn,
      patientName: null,
      lineName: "Ploy 🌷",
      linePicture: null,
      code: "482915",
      ref: "K7QD",
      expiresAt: new Date(now.getTime() + 9 * 60 * 1000).toISOString(),
    },
  ];

  return {
    doctor: { name: DOCTOR, email: "siriporn@example.com" },
    patients,
    invited: [newcomer],
    linkRequests,
  };
}

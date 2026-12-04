/**
 * Demo data store kept in localStorage: fictional chat and readings for accounts picked in /dev.
 * Real chat and readings come from the API (chat.ts, logbook.ts) and are never stored here; for real
 * accounts only `seen.meds` is used.
 *
 * Seed values for the past 15 days are the paper logbook from the project brief (values only — no patient identity).
 */
import { addDays, toIsoDate } from "./format";
import type { Meal, TestType } from "./glucose";
import { dueTime } from "./schedule";
import type { Reading } from "./logbook";
import { DEMO_DB_KEY, getDemoAccount, notifyStorageChange } from "./storage";

type DemoReading = Omit<Reading, "photo"> & { photo?: string | null };

export type ChatMessage =
  | {
      id: string;
      sender: "patient";
      at: string;
      subject: string;
      body: string;
      photos: string[];
      /** seeded messages have no real images, only a count */
      photoCount?: number;
      /** when the doctor read it */
      readAt?: string | null;
    }
  | { id: string; sender: "doctor"; at: string; body: string; readAt?: string | null }
  | {
      id: string;
      sender: "system";
      kind: "med_update";
      at: string;
      prescriptionId: string;
      title: string;
      dose: number;
      /** other insulins in the same prescription */
      more?: number;
    };

export type Db = {
  version: 2;
  /** first day of the pre → 1h → 2h rotation */
  scheduleStart: string;
  readings: DemoReading[];
  messages: ChatMessage[];
  /** ISO timestamps of when the patient last opened chat / meds (drives unread dots) */
  seen: { chat?: string; meds?: string };
};

const uid = () => Math.random().toString(36).slice(2, 10);

// daysAgo → [test type, breakfast, lunch, dinner]; null = not recorded
const SEED: [number, TestType, number | null, number | null, number | null][] =
  [
    [15, "pre", 107, 99, 103],
    [14, "pp1h", 134, 110, 147],
    [13, "pp2h", 162, 105, 135],
    [12, "pre", 97, 105, 108],
    [11, "pp1h", 121, 177, 126],
    [10, "pp2h", 136, 169, 149],
    [9, "pre", 104, 97, 109],
    [8, "pp1h", 114, 140, 135],
    [7, "pp2h", 137, 151, 126],
    [6, "pre", 91, 95, 101],
    [5, "pp1h", 117, 151, 163],
    [4, "pp2h", 125, 157, 137],
    [3, "pre", 111, 92, 95],
    [2, "pp1h", 122, 159, 145],
    [1, "pp2h", 131, 106, 128],
  ];

const SEED_FOOD: Partial<Record<Meal, string>> = {
  breakfast: "ข้าวต้มหมู + ไข่ต้ม",
  lunch: "ข้าวมันไก่ + ชาเย็น",
  dinner: "ข้าวกล้อง + แกงจืดเต้าหู้",
};

function seed(now: Date): Db {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = (daysAgo: number, hhmm: string) => {
    const d = addDays(today, -daysAgo);
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate(),
      h,
      m,
    ).toISOString();
  };

  const readings: DemoReading[] = [];
  for (const [daysAgo, testType, ...values] of SEED) {
    const date = toIsoDate(addDays(today, -daysAgo));
    (["breakfast", "lunch", "dinner"] as Meal[]).forEach((meal, i) => {
      const value = values[i];
      if (value === null) return;
      const time = dueTime(meal, testType).replace(/:00$/, ":05");
      readings.push({
        id: uid(),
        date,
        meal,
        testType,
        time,
        value,
        food: SEED_FOOD[meal] ?? "",
        note: "",
      });
    });
  }
  // today's breakfast, once its time has passed
  if (now.getHours() >= 8) {
    readings.push({
      id: uid(),
      date: toIsoDate(today),
      meal: "breakfast",
      testType: "pre",
      time: "08:05",
      value: 88,
      food: "",
      note: "",
    });
  }

  return {
    version: 2,
    scheduleStart: toIsoDate(addDays(today, -15)),
    readings: getDemoAccount() ? readings : [],
    messages: [
      {
        id: uid(),
        sender: "patient",
        at: at(1, "14:20"),
        subject: "ค่าหลังมื้อกลางวันสูงทุกวัน",
        body: "กินข้าว 1 ทัพพี แต่ยังเกิน 150 ค่ะ",
        photos: [],
        photoCount: 2,
      },
      {
        id: uid(),
        sender: "doctor",
        at: at(1, "17:05"),
        body: "ลองเปลี่ยนชาเย็นเป็นน้ำเปล่า และลดข้าวเหลือครึ่งทัพพีนะคะ",
      },
      {
        id: uid(),
        sender: "system",
        kind: "med_update",
        at: at(1, "17:10"),
        prescriptionId: "rx-3",
        title: "Humulin N ก่อนนอน",
        dose: 10,
      },
    ],
    seen: {},
  };
}

function save(db: Db) {
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    // quota exceeded (large photos) — the change is lost on reload
  }
  notifyStorageChange();
}

export function parseDb(raw: string | null): Db | null {
  if (!raw) return null;
  try {
    const db = JSON.parse(raw) as Db;
    return db.version === 2 ? db : null;
  } catch {
    return null;
  }
}

/** Reads the store, seeding demo data on first use. Use `useDb()` in components. */
export function loadDb(): Db {
  const db = parseDb(localStorage.getItem(DEMO_DB_KEY));
  if (db) return db;
  const seeded = seed(new Date());
  save(seeded);
  return seeded;
}

export function saveDemoReading(input: Omit<Reading, "id">): Reading {
  const db = loadDb();
  const same = (r: DemoReading) =>
    r.date === input.date && r.meal === input.meal && r.testType === input.testType;
  const reading = { ...input, id: db.readings.find(same)?.id ?? uid() };
  db.readings = [...db.readings.filter((r) => !same(r)), reading];
  save(db);
  return reading;
}

export function deleteDemoReading(id: string) {
  const db = loadDb();
  db.readings = db.readings.filter((r) => r.id !== id);
  save(db);
}

export function sendPatientMessage(input: {
  subject: string;
  body: string;
  photos: string[];
}) {
  const db = loadDb();
  db.messages = [
    ...db.messages,
    { id: uid(), sender: "patient", at: new Date().toISOString(), ...input },
  ];
  save(db);
}

/** The doctor wrote something after the patient last opened the chat. */
export function hasUnreadChat(db: Db) {
  const last = db.messages.findLast((m) => m.sender === "doctor");
  return !!last && (!db.seen.chat || db.seen.chat < last.at);
}

export function markSeen(key: keyof Db["seen"]) {
  const db = loadDb();
  db.seen = { ...db.seen, [key]: new Date().toISOString() };
  save(db);
}

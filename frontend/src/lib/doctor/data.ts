"use client";

/**
 * Doctor dashboard data. PREVIEW: everything comes from mock.ts and lives in memory, so the screens can be
 * tried before the doctor API exists. Swap `seed()` for API calls when the backend is ready; the screens only
 * use the types, hooks and actions below.
 */
import { use, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import type { DiabetesType } from "../patient";
import type { Meal, TestType, Threshold } from "../glucose";
import { seed } from "./mock";

export type Doctor = { name: string; email: string };

export type DoctorReading = {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  meal: Meal;
  testType: TestType;
  /** "HH:mm" */
  time: string;
  value: number;
};

export type CheckMode = "rotate" | "all";

/** A test plan applies from `effectiveFrom` until the next one starts. */
export type DoctorPlan = {
  effectiveFrom: string;
  mode: CheckMode;
  /** rotate mode: one type per day, in this order, starting on `effectiveFrom` */
  rotation: TestType[];
  /** "HH:mm" */
  mealTimes: Record<Meal, string>;
  thresholds: Record<TestType, Threshold>;
};

export type RxItem = {
  insulin: string;
  /** e.g. "NPH · ออกฤทธิ์ปานกลาง" */
  kind: string;
  doseUnits: number;
  /** e.g. "ก่อนนอน 21:00" */
  injectTime: string;
  injectSite: string;
};

export type DoctorPrescription = {
  id: string;
  doctor: string;
  /** ISO timestamp of when it was written */
  prescribedAt: string;
  /** "YYYY-MM-DD" */
  effectiveFrom: string;
  items: RxItem[];
  note: string;
};

export type DoctorMessage = {
  id: string;
  sender: "patient" | "doctor" | "system";
  /** ISO timestamp */
  at: string;
  subject: string;
  body: string;
  /** image src (data URL); "" = a placeholder tile in the preview's sample messages */
  photos: string[];
  /** patient messages: when the doctor opened the chat */
  readAt: string | null;
};

export type DoctorPatient = {
  id: string;
  hn: string;
  firstName: string;
  lastName: string;
  age: number;
  diabetesType: DiabetesType;
  /** "YYYY-MM-DD" */
  edd: string;
  diagnosedAt: string;
  prepregWeightKg: number;
  weightKg: number;
  /** last time the doctor saw the patient's data */
  lastFollowUp: string;
  /** oldest first */
  plans: DoctorPlan[];
  readings: DoctorReading[];
  /** newest first */
  prescriptions: DoctorPrescription[];
  /** oldest first */
  messages: DoctorMessage[];
};

/** Added by the clinic (HN + mobile) but hasn't signed in and registered yet. */
export type InvitedPatient = { hn: string; phone: string; addedAt: string };

/**
 * A patient at the clinic asked for their first-time code (they signed in with LINE and entered HN + phone).
 * The code shows only on their doctor's dashboard; the doctor checks the LINE name and picture against
 * the person in the room, then reads the code out. Same shape as GET /api/doctor/link-requests.
 */
export type LinkRequest = {
  patientId: string;
  hn: string;
  patientName: string | null;
  lineName: string;
  linePicture: string | null;
  code: string;
  ref: string;
  /** ISO timestamp; codes last 10 minutes (backend LINK_TTL_MS) */
  expiresAt: string;
};

export type DoctorData = {
  doctor: Doctor;
  patients: DoctorPatient[];
  /** newest first */
  invited: InvitedPatient[];
  linkRequests: LinkRequest[];
};

let data: DoctorData | undefined;
/** The real signed-in doctor (set by DoctorGate); the rest of the data is still the preview's. */
let signedIn: Doctor | null = null;

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setSignedInDoctor(doctor: Doctor) {
  signedIn = doctor;
  if (data && data.doctor.email !== doctor.email) {
    data = { ...data, doctor };
    listeners.forEach((l) => l());
  }
}

function update(patientId: string, change: (p: DoctorPatient) => DoctorPatient) {
  if (!data) return;
  data = { ...data, patients: data.patients.map((p) => (p.id === patientId ? change(p) : p)) };
  listeners.forEach((l) => l());
}

export function useDoctorData(): DoctorData {
  use(browser("Mock dashboard data is created in the browser, relative to today."));
  data ??= { ...seed(new Date()), ...(signedIn ? { doctor: signedIn } : {}) };
  const current = useSyncExternalStore(
    subscribe,
    () => data,
    () => undefined,
  );
  if (!current) throw new Error("doctor data not loaded");
  return current;
}

export function usePatient(id: string): DoctorPatient | undefined {
  return useDoctorData().patients.find((p) => p.id === id);
}

const newId = () => Math.random().toString(36).slice(2, 10);

export class AddPatientError extends Error {}

/**
 * Lets the patient sign in with this HN + mobile number (they link LINE at the clinic the first time,
 * then fill in their profile). Mirrors the backend rules: HN up to 50 characters and unique, mobile 0XXXXXXXXX.
 */
export function addPatient(hn: string, phone: string) {
  if (!data) return;
  const taken = data.patients.some((p) => p.hn === hn) || data.invited.some((p) => p.hn === hn);
  if (taken) throw new AddPatientError(`HN ${hn} มีอยู่ในระบบแล้ว`);
  data = { ...data, invited: [{ hn, phone, addedAt: new Date().toISOString() }, ...data.invited] };
  listeners.forEach((l) => l());
}

/** Same shape as the patient's "ข้อความใหม่": subject, message, up to 4 photos. */
export function sendDoctorMessage(patientId: string, reply: { subject: string; body: string; photos: string[] }) {
  update(patientId, (p) => ({
    ...p,
    messages: [
      ...p.messages,
      { id: newId(), sender: "doctor", at: new Date().toISOString(), ...reply, readAt: null },
    ],
  }));
}

export function markPatientMessagesRead(patientId: string) {
  const now = new Date().toISOString();
  const p = data?.patients.find((x) => x.id === patientId);
  if (!p?.messages.some((m) => m.sender === "patient" && !m.readAt)) return;
  update(patientId, (x) => ({
    ...x,
    messages: x.messages.map((m) => (m.sender === "patient" && !m.readAt ? { ...m, readAt: now } : m)),
  }));
}

export function addPrescription(patientId: string, rx: Omit<DoctorPrescription, "id" | "prescribedAt" | "doctor">) {
  const at = new Date().toISOString();
  const doctor = data?.doctor.name ?? "";
  const first = rx.items[0];
  update(patientId, (p) => ({
    ...p,
    prescriptions: [{ ...rx, id: newId(), prescribedAt: at, doctor }, ...p.prescriptions],
    messages: [
      ...p.messages,
      {
        id: newId(),
        sender: "system",
        at,
        subject: "",
        body: first
          ? `ส่งคำสั่งยาใหม่ให้ผู้ป่วย · ${rx.items.map((i) => `${i.insulin} ${i.doseUnits} ยูนิต`).join(" · ")}`
          : "ส่งคำสั่งยาใหม่ให้ผู้ป่วย · หยุดยาทั้งหมด",
        photos: [],
        readAt: null,
      },
    ],
  }));
}


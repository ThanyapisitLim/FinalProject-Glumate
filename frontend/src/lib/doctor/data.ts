"use client";

/**
 * Doctor dashboard data, from the backend (lib/doctor/api.ts). Kept in memory and refreshed when the window
 * comes back into view and every few seconds while a screen is open, like the patient app's stores.
 */
import { use, useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, type ApiMessage } from "../api";
import type { TestType, Threshold } from "../glucose";
import { dataUrlToBlob } from "../image";
import type { Logbook, Reading } from "../logbook";
import type { Comorbidity, DiabetesType, TreatmentPlan } from "../patient";
import {
  attachmentUrl,
  readingPhotoUrl,
  getLinkRequests,
  getPatient,
  deletePatient,
  getPatients,
  postPatient,
  postPrescription,
  postReply,
  putMessagesRead,
  putPatient,
  putPatientDisabled,
  type ApiPatientDetail,
  type ApiPatientSummary,
  type LinkRequest,
} from "./api";

export type { LinkRequest };

// ---------- Types the screens use ----------

/** A row of the patient list. Not registered yet = only HN and phone. */
export type PatientRow = {
  id: string;
  hn: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  edd: string | null;
  diabetesType: DiabetesType | null;
  registered: boolean;
  /** turned off by the doctor (patients.disabled) */
  disabled: boolean;
  lastReadingDate: string | null;
  unread: number;
  /** ISO timestamp: the doctor's last reply or prescription */
  lastFollowUp: string | null;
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
  /** "YYYY-MM-DD" */
  prescribedAt: string;
  effectiveFrom: string;
  /** ISO timestamp of when it was sent */
  createdAt: string;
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
  /** image URLs */
  photos: string[];
  /** patient messages: when the doctor read it */
  readAt: string | null;
  /** system "ปรับยา" card: the prescription it announces */
  prescriptionId: string | null;
  /** system "ปรับยา" card: the first insulin of that prescription, and how many others it has */
  medication: { insulin: string; doseUnits: number; injectTime: string; more: number } | null;
};

export type DoctorPatient = {
  id: string;
  hn: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  /** "YYYY-MM-DD" */
  birthDate: string | null;
  edd: string | null;
  diagnosedAt: string | null;
  diabetesType: DiabetesType | null;
  prepregWeightKg: number | null;
  heightCm: number | null;
  comorbidities: Comorbidity[];
  comorbidityOther: string | null;
  drugAllergies: string | null;
  treatmentPlans: TreatmentPlan[];
  /** ISO timestamps; null = not yet */
  consentAt: string | null;
  futureResearchConsent: boolean | null;
  lineLinkedAt: string | null;
  /** ISO timestamp; null = hasn't registered in the app yet */
  registeredAt: string | null;
  /** turned off by the doctor (patients.disabled): can't sign in */
  disabled: boolean;
  /** Same shape as the patient app's logbook, so the table follows the same rules (lib/schedule.ts). */
  book: Logbook;
  thresholds: Record<TestType, Threshold>;
  readings: Reading[];
  /** newest first */
  prescriptions: DoctorPrescription[];
  /** oldest first */
  messages: DoctorMessage[];
};

// ---------- Mapping ----------

const toRow = (p: ApiPatientSummary): PatientRow => ({
  id: p.id,
  hn: p.hn,
  phone: p.phone,
  firstName: p.firstName,
  lastName: p.lastName,
  edd: p.edd,
  diabetesType: p.diabetesType as DiabetesType | null,
  registered: p.registeredAt !== null,
  disabled: p.disabled,
  lastReadingDate: p.lastReadingDate,
  unread: p.unread,
  lastFollowUp: p.lastFollowUp,
});

const medicationOf = (m: ApiMessage): DoctorMessage["medication"] =>
  m.medication
    ? {
        insulin: m.medication.insulin,
        doseUnits: Number(m.medication.doseUnits),
        injectTime: m.medication.injectTime,
        more: m.medication.count - 1,
      }
    : null;

function toDetail(d: ApiPatientDetail): DoctorPatient {
  const p = d.profile;
  const readings: Reading[] = d.readings.map((r) => ({
    id: r.id,
    date: r.date,
    meal: r.meal,
    testType: r.testType,
    time: r.time,
    value: r.value,
    food: r.food,
    note: r.note,
    photo: r.photoId ? readingPhotoUrl(p.id, r.id, r.photoId) : null,
    recordedAt: r.createdAt,
    editedAt: r.updatedAt,
  }));
  return {
    id: p.id,
    hn: p.hn,
    phone: p.phone,
    firstName: p.firstName,
    lastName: p.lastName,
    birthDate: p.birthDate,
    edd: p.edd,
    diagnosedAt: p.diagnosedAt,
    diabetesType: p.diabetesType,
    prepregWeightKg: p.prepregWeightKg,
    heightCm: p.heightCm,
    comorbidities: p.comorbidities,
    comorbidityOther: p.comorbidityOther,
    drugAllergies: p.drugAllergies,
    treatmentPlans: p.treatmentPlans,
    consentAt: p.consentAt,
    futureResearchConsent: p.futureResearchConsent,
    lineLinkedAt: p.lineLinkedAt,
    registeredAt: p.registeredAt,
    disabled: d.disabled,
    book: { plans: d.plans, thresholds: d.thresholds, readings, registeredAt: p.registeredAt },
    thresholds: d.thresholds,
    readings,
    prescriptions: d.prescriptions.map((rx) => ({
      ...rx,
      items: rx.items.map((i) => ({ ...i, doseUnits: Number(i.doseUnits) })),
    })),
    // test_reminder doesn't belong in the chat with the doctor (same as the patient app).
    messages: d.messages
      .filter((m) => m.sender !== "system" || m.kind === "med_update")
      .map((m) => ({
        id: m.id,
        sender: m.sender,
        at: m.at,
        subject: m.subject,
        body: m.body,
        photos: m.photos.map((a) => attachmentUrl(p.id, a)),
        readAt: m.readAt,
        prescriptionId: m.prescriptionId,
        medication: medicationOf(m),
      })),
  };
}

// ---------- A small cache per resource ----------

function resource<T>(fetcher: () => Promise<T>) {
  let value: T | undefined;
  let loading: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  const fetchNow = async () => {
    value = await fetcher();
    listeners.forEach((l) => l());
  };
  const load = () => {
    loading ??= fetchNow().catch((err) => {
      loading = undefined; // lets error.tsx try again
      throw err;
    });
    return loading;
  };
  const subscribe = (onChange: () => void) => {
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  };

  return {
    /** Suspends until the first load. */
    useValue(): T {
      use(load());
      return useSyncExternalStore(
        subscribe,
        () => value as T,
        () => value as T,
      );
    },
    /** Keeps what is on screen when the backend can't be reached. */
    refresh: (): Promise<void> => (value === undefined ? load() : fetchNow().catch(() => {})),
  };
}

const patients = resource(async () => (await getPatients()).map(toRow));
const details = new Map<string, ReturnType<typeof resource<DoctorPatient | null>>>();

function detail(id: string) {
  let r = details.get(id);
  if (!r) {
    r = resource<DoctorPatient | null>(async () => {
      try {
        return toDetail(await getPatient(id));
      } catch (err) {
        // No such patient, or not this doctor's patient.
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    });
    details.set(id, r);
  }
  return r;
}

/** Refresh when the doctor comes back to the window, and every `everyMs` while it is in view. */
function useLiveRefresh(refresh: () => unknown, everyMs: number) {
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(onVisible, everyMs);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [refresh, everyMs]);
}

// ---------- Hooks ----------

/** The doctor's patients, newest first. Refreshes every 30 s while the list is open. */
export function usePatients(): PatientRow[] {
  const rows = patients.useValue();
  useLiveRefresh(patients.refresh, 30_000);
  return rows;
}

/** null = not found (or not this doctor's patient). Refreshes every 15 s so new messages show up. */
export function usePatient(id: string): DoctorPatient | null {
  const r = detail(id);
  const p = r.useValue();
  useLiveRefresh(r.refresh, 15_000);
  return p;
}

/** First-time sign-in codes. The patient waits in the room for it, so check every 3 s. */
export function useLinkRequests(): LinkRequest[] {
  const [requests, setRequests] = useState<LinkRequest[]>([]);
  useEffect(() => {
    let live = true;
    const load = () =>
      getLinkRequests().then(
        (r) => {
          if (live) setRequests(r);
        },
        () => {},
      );
    load();
    const timer = setInterval(load, 3_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  return requests;
}

// ---------- Actions (throw ApiError; nothing is saved then) ----------

/** Lets the patient sign in with this HN + mobile number. 409 when the HN is already in the system. */
export async function addPatient(hn: string, phone: string) {
  const { id } = await postPatient(hn, phone);
  await patients.refresh();
  return id;
}

/** Fix the HN or number of a patient added by mistake (only before they register). */
export async function editPatient(id: string, hn: string, phone: string) {
  await putPatient(id, hn, phone);
  await patients.refresh();
}

/** Remove a patient added by mistake (only before they register). */
export async function removePatient(id: string) {
  await deletePatient(id);
  await patients.refresh();
}

/** Turn a patient off or back on; saved as patients.disabled (true / false). */
export async function setPatientDisabled(id: string, disabled: boolean) {
  await putPatientDisabled(id, disabled);
  await Promise.all([patients.refresh(), details.get(id)?.refresh()]);
}

/** Same form as the patient's "ข้อความใหม่": subject, message, up to 4 JPEG photos (data URLs). */
export async function sendDoctorMessage(
  patientId: string,
  reply: { subject: string; body: string; photos: string[] },
) {
  const form = new FormData();
  form.append("subject", reply.subject);
  form.append("body", reply.body);
  for (const [i, dataUrl] of reply.photos.entries()) {
    form.append("photo", dataUrlToBlob(dataUrl), `photo-${i + 1}.jpg`);
  }
  await postReply(patientId, form);
  await Promise.all([detail(patientId).refresh(), patients.refresh()]);
}

/** The doctor opened the chat: the patient's messages count as read. */
export async function markPatientMessagesRead(patientId: string) {
  await putMessagesRead(patientId).catch(() => {});
  await Promise.all([detail(patientId).refresh(), patients.refresh()]);
}

export async function addPrescription(patientId: string, rx: { effectiveFrom: string; note: string; items: RxItem[] }) {
  await postPrescription(patientId, rx);
  await Promise.all([detail(patientId).refresh(), patients.refresh()]);
}

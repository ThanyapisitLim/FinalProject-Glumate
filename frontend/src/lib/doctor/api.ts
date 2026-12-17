/**
 * Doctor dashboard calls (backend controller/doctor-patients.ts and controller/doctor.ts).
 * The session is the doctor's own HttpOnly cookie; a 401 means it ended, so go back to the login page.
 */
import { ApiError, request, type ApiMessage, type ApiReading, type Profile } from "../api";
import type { Meal, TestType, Threshold } from "../glucose";
import { LOGIN_PAGE } from "./session";

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    return await request<T>(method, `/doctor${path}`, body);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) window.location.replace(LOGIN_PAGE);
    throw err;
  }
}

export type ApiPatientSummary = {
  id: string;
  hn: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  /** "YYYY-MM-DD" */
  edd: string | null;
  diabetesType: string | null;
  /** ISO timestamps */
  registeredAt: string | null;
  lineLinkedAt: string | null;
  /** true = the doctor turned this patient off (patients.disabled) */
  disabled: boolean;
  /** "YYYY-MM-DD" */
  lastReadingDate: string | null;
  unread: number;
  lastFollowUp: string | null;
  createdAt: string;
};

export type ApiPrescriptionItem = {
  insulin: string;
  kind: string;
  doseUnits: number | string;
  /** e.g. "ก่อนนอน 21:00" */
  injectTime: string;
  injectSite: string;
};

export type ApiPrescription = {
  id: string;
  doctor: string;
  /** "YYYY-MM-DD" */
  prescribedAt: string;
  effectiveFrom: string;
  note: string;
  /** ISO timestamp */
  createdAt: string;
  items: ApiPrescriptionItem[];
};

export type ApiPatientDetail = {
  profile: Profile;
  /** patients.disabled: the doctor turned this patient off */
  disabled: boolean;
  plans: { effectiveFrom: string; rotation: TestType[] }[];
  thresholds: Record<TestType, Threshold>;
  readings: ApiReading[];
  /** newest first */
  prescriptions: ApiPrescription[];
  /** oldest first */
  messages: ApiMessage[];
};

/** Same shape as backend utils/otp.ts pendingLinkRequests, plus HN and name. */
export type LinkRequest = {
  patientId: string;
  hn: string;
  patientName: string | null;
  lineName: string;
  linePicture: string | null;
  code: string;
  ref: string;
  /** ISO timestamp; codes last 10 minutes */
  expiresAt: string;
};

export const getPatients = () => call<ApiPatientSummary[]>("GET", "/patients");
export const postPatient = (hn: string, phone: string) => call<{ id: string }>("POST", "/patients", { hn, phone });
/** Only before the patient registers (fixing a wrong HN or number). */
export const putPatient = (id: string, hn: string, phone: string) => call<null>("PUT", `/patients/${id}`, { hn, phone });
export const deletePatient = (id: string) => call<null>("DELETE", `/patients/${id}`);
export const putPatientDisabled = (id: string, disabled: boolean) =>
  call<null>("PUT", `/patients/${id}/disabled`, { disabled });
/** Everything about the doctor's patients except OTP, chat and system data (backend model/export.ts). */
export type ApiExport = {
  patients: Profile[];
  readings: {
    patientId: string;
    date: string;
    meal: Meal;
    testType: TestType;
    /** "HH:mm" */
    time: string;
    value: number;
    food: string | null;
    note: string | null;
    /** ISO timestamps */
    createdAt: string;
    updatedAt: string;
  }[];
  thresholds: {
    patientId: string;
    testType: TestType;
    min: number;
    max: number;
    maxInclusive: boolean;
    updatedAt: string;
  }[];
  testPlans: { patientId: string; effectiveFrom: string; rotation: TestType[] }[];
  /** one row per insulin item */
  prescriptions: {
    patientId: string;
    prescriptionId: string;
    prescribedAt: string;
    effectiveFrom: string;
    doctor: string;
    note: string | null;
    insulin: string;
    kind: string | null;
    doseUnits: number;
    injectTimeLabel: string;
    injectTime: string | null;
    injectSite: string | null;
  }[];
};

export const getPatientsExport = () => call<ApiExport>("GET", "/patients/export");
export const getPatient = (id: string) => call<ApiPatientDetail>("GET", `/patients/${id}`);
/** Fields: subject, body, photo (JPEG, up to 4). */
export const postReply = (id: string, form: FormData) => call<{ id: string }>("POST", `/patients/${id}/messages`, form);
export const putMessagesRead = (id: string) => call<null>("PUT", `/patients/${id}/messages/read`);
export const attachmentUrl = (patientId: string, attachmentId: string) =>
  `/api/doctor/patients/${patientId}/attachments/${attachmentId}`;
/** `photoId` changes with the photo, so a new one is never served from cache. */
export const readingPhotoUrl = (patientId: string, readingId: string, photoId: string) =>
  `/api/doctor/patients/${patientId}/readings/${readingId}/photo?v=${photoId}`;
export const postPrescription = (
  id: string,
  rx: {
    effectiveFrom: string;
    note: string;
    items: { insulin: string; kind: string; doseUnits: number; injectTime: string; injectSite: string }[];
  },
) => call<{ id: string }>("POST", `/patients/${id}/prescriptions`, rx);
export const getLinkRequests = () => call<LinkRequest[]>("GET", "/link-requests");

/**
 * Backend calls. `/api/*` is proxied to the backend (next.config.ts), so the HttpOnly
 * session cookie is same-origin and never readable from JavaScript.
 */
import { YEAR_OFFSET, addDays, daysBetween, fromIsoDate, toIsoDate } from "./format";
import { dataUrlToBlob } from "./image";
import type { Meal, TestType, Threshold } from "./glucose";
import type { PrescriptionItem } from "./prescriptions";
import type { Comorbidity, DiabetesType, Patient, TreatmentPlan } from "./patient";
import { t, tServer } from "./i18n";

/** Dates are "YYYY-MM-DD". */
export type ProfileInput = {
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  prepregWeightKg: number | null;
  heightCm: number | null;
  edd: string | null;
  diabetesType: DiabetesType | null;
  diagnosedAt: string | null;
  comorbidities: Comorbidity[];
  /** set only when comorbidities has "other" */
  comorbidityOther: string | null;
  drugAllergies: string | null;
  treatmentPlans: TreatmentPlan[];
};

export type Profile = ProfileInput & {
  id: string;
  hn: string;
  phone: string;
  consentAt: string | null;
  /** agreed to the data being used in future studies (consent page) · null = not asked yet */
  futureResearchConsent: boolean | null;
  /** null = has not completed the register screen */
  registeredAt: string | null;
  /** null = no LINE account linked yet (done at the clinic) */
  lineLinkedAt: string | null;
};

/** Where login codes go, set on the backend (OTP_CHANNEL). "log" = the backend terminal, in development. */
export type OtpChannel = "log" | "line";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const isRaw = (body: unknown): body is Blob | FormData => body instanceof Blob || body instanceof FormData;

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      // A Blob or FormData sets its own Content-Type.
      headers: body === undefined || isRaw(body) ? undefined : { "Content-Type": "application/json" },
      body: body === undefined || isRaw(body) ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, t("เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่"));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, tServer(data?.message ?? "ระบบขัดข้อง กรุณาลองใหม่"));
  return data as T;
}

/** "line": this HN hasn't linked LINE yet, so go link it (the code shows on the doctor's dashboard). */
export const requestOtp = (hn: string, phone: string) =>
  request<
    { next: "line" } | { next: "otp"; challengeId: string; ref: string; channel: OtpChannel | null }
  >("POST", "/auth/request-otp", { hn, phone });
export const verifyOtp = (challengeId: string, code: string) =>
  request<Profile>("POST", "/auth/verify-otp", { challengeId, code });
export const logout = () => request<null>("POST", "/auth/logout");
export const getMe = () => request<Profile>("GET", "/me");
/** The LINE account sign-in codes go to. `name` / `picture` are null when LINE can't be reached. */
export const getMeLine = () =>
  request<{ linked: boolean; linkedAt: string | null; name: string | null; picture: string | null }>("GET", "/me/line");

/** Linking LINE at the clinic: the code shows on the doctor's dashboard. See backend controller/line.ts. */
export const getLinkStatus = () =>
  request<{ available: boolean; line: { name: string; picture: string | null } | null }>("GET", "/link");
export const requestLink = (hn: string, phone: string) =>
  request<{ challengeId: string; ref: string }>("POST", "/link/request", { hn, phone });
export const verifyLink = (challengeId: string, code: string) =>
  request<Profile>("POST", "/link/verify", { challengeId, code });
/** `futureResearchConsent` is sent from the consent page; left out, the stored answer stays. */
export const saveMe = (input: ProfileInput, futureResearchConsent?: boolean) =>
  request<Profile>("PUT", "/me", { ...input, consent: true, futureResearchConsent });

export type ApiReading = {
  id: string;
  date: string;
  meal: Meal;
  testType: TestType;
  time: string;
  value: number;
  food: string;
  note: string;
  /** changes whenever the photo does; null = no photo */
  photoId: string | null;
  /** ISO timestamps: when the patient first saved it, and last changed it */
  createdAt: string;
  updatedAt: string;
};

export const getLogbook = () =>
  request<{
    registeredAt: string | null;
    plans: { effectiveFrom: string; rotation: TestType[] }[];
    thresholds: Record<TestType, Threshold>;
    readings: ApiReading[];
  }>("GET", "/logbook");
export const putReading = (input: Omit<ApiReading, "id" | "photoId" | "createdAt" | "updatedAt">) =>
  request<ApiReading>("PUT", "/readings", input);
export const deleteReading = (id: string) => request<null>("DELETE", `/readings/${id}`);
export const putReadingPhoto = async (id: string, dataUrl: string) =>
  request<ApiReading>("PUT", `/readings/${id}/photo`, dataUrlToBlob(dataUrl));
export const deleteReadingPhoto = (id: string) =>
  request<ApiReading>("DELETE", `/readings/${id}/photo`);

/** Newest first. Dates are "YYYY-MM-DD", `createdAt` is an ISO timestamp. */
export const getPrescriptions = () =>
  request<
    {
      id: string;
      doctor: string;
      prescribedAt: string;
      effectiveFrom: string;
      createdAt: string;
      items: PrescriptionItem[];
      note: string;
    }[]
  >("GET", "/prescriptions");

export type ApiMessage = {
  id: string;
  sender: "patient" | "doctor" | "system";
  kind: "med_update" | "test_reminder" | null;
  /** ISO timestamp */
  at: string;
  subject: string;
  body: string;
  /** when the other side read it */
  readAt: string | null;
  prescriptionId: string | null;
  /** attachment ids */
  photos: string[];
  /** med_update: the first insulin of that prescription, and how many there are */
  medication: { insulin: string; injectTime: string; doseUnits: number; count: number } | null;
};

/** Oldest first. */
export const getMessages = () =>
  request<{ doctor: { name: string; initials: string } | null; messages: ApiMessage[] }>("GET", "/messages");
/** Fields: subject, body, photo (JPEG, up to 4). */
export const sendMessage = (form: FormData) => request<ApiMessage>("POST", "/messages", form);
export const markMessagesRead = () => request<null>("PUT", "/messages/read");

/** Settings → report a problem / ask to delete the account. The clinic handles both. */
export type SupportRequest = {
  kind: "problem" | "delete_account";
  category?: "bug" | "wrong_data" | "login" | "suggestion" | "other";
  message?: string;
  /** app version, browser, language, screen size; never health data */
  appInfo?: Record<string, string>;
};
export const postSupport = (r: SupportRequest) => request<{ id: string; createdAt: string }>("POST", "/support", r);
export const getSupportStatus = () => request<{ deleteRequestedAt: string | null }>("GET", "/support");

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : t("ระบบขัดข้อง กรุณาลองใหม่");

const PREGNANCY_DAYS = 280;

/** EDD from gestational age on `now`. */
export const eddFromGa = (weeks: number, days: number, now: Date) =>
  toIsoDate(addDays(now, PREGNANCY_DAYS - (weeks * 7 + days)));

/** "YYYY-MM-DD" → dd/mm/yyyy in the era of the chosen language */
function toDateInput(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${Number(y) + YEAR_OFFSET}`;
}

/** Server profile → the shape the screens use. Gestational age is derived from EDD (docs/database-erd.md §4). */
export function toPatient(p: ProfileInput & Pick<Profile, "hn" | "consentAt">, now = new Date()): Patient {
  const ga = p.edd ? PREGNANCY_DAYS - daysBetween(now, fromIsoDate(p.edd)) : -1;
  return {
    hn: p.hn,
    firstName: p.firstName ?? "",
    lastName: p.lastName ?? "",
    dob: toDateInput(p.birthDate),
    prepregWeightKg: p.prepregWeightKg === null ? "" : String(p.prepregWeightKg),
    heightCm: p.heightCm === null ? "" : String(p.heightCm),
    gaWeeks: ga >= 0 ? String(Math.floor(ga / 7)) : "",
    gaDays: ga >= 0 ? String(ga % 7) : "",
    gaRecordedAt: ga >= 0 ? now.toISOString() : null,
    edd: toDateInput(p.edd),
    diabetesType: p.diabetesType,
    diagnosedAt: toDateInput(p.diagnosedAt),
    comorbidities: p.comorbidities,
    comorbidityOther: p.comorbidityOther ?? "",
    drugAllergies: p.drugAllergies ?? "",
    treatmentPlans: p.treatmentPlans,
    consentAt: p.consentAt,
  };
}

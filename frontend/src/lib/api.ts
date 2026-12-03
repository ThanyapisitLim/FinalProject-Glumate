/**
 * Backend calls. `/api/*` is proxied to the backend (next.config.ts), so the HttpOnly
 * session cookie is same-origin and never readable from JavaScript.
 */
import { addDays, daysBetween, fromIsoDate, toIsoDate } from "./format";
import type { Comorbidity, DiabetesType, Patient, TreatmentPlan } from "./patient";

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
  drugAllergies: string | null;
  treatmentPlans: TreatmentPlan[];
};

export type Profile = ProfileInput & {
  id: string;
  hn: string;
  phone: string;
  consentAt: string | null;
  /** null = has not completed the register screen */
  registeredAt: string | null;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "ระบบขัดข้อง กรุณาลองใหม่");
  return data as T;
}

export const requestOtp = (hn: string, phone: string) =>
  request<{ challengeId: string; ref: string }>("POST", "/auth/request-otp", { hn, phone });
export const verifyOtp = (challengeId: string, code: string) =>
  request<Profile>("POST", "/auth/verify-otp", { challengeId, code });
export const logout = () => request<null>("POST", "/auth/logout");
export const getMe = () => request<Profile>("GET", "/me");
export const saveMe = (input: ProfileInput) =>
  request<Profile>("PUT", "/me", { ...input, consent: true });

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : "ระบบขัดข้อง กรุณาลองใหม่";

const PREGNANCY_DAYS = 280;

/** EDD from gestational age on `now`. */
export const eddFromGa = (weeks: number, days: number, now: Date) =>
  toIsoDate(addDays(now, PREGNANCY_DAYS - (weeks * 7 + days)));

/** "YYYY-MM-DD" → dd/mm/yyyy (B.E.) */
function toThaiDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${Number(y) + 543}`;
}

/** Server profile → the shape the screens use. Gestational age is derived from EDD (docs/database-erd.md §4). */
export function toPatient(p: ProfileInput & Pick<Profile, "hn" | "consentAt">, now = new Date()): Patient {
  const ga = p.edd ? PREGNANCY_DAYS - daysBetween(now, fromIsoDate(p.edd)) : -1;
  return {
    hn: p.hn,
    firstName: p.firstName ?? "",
    lastName: p.lastName ?? "",
    dob: toThaiDate(p.birthDate),
    prepregWeightKg: p.prepregWeightKg === null ? "" : String(p.prepregWeightKg),
    heightCm: p.heightCm === null ? "" : String(p.heightCm),
    gaWeeks: ga >= 0 ? String(Math.floor(ga / 7)) : "",
    gaDays: ga >= 0 ? String(ga % 7) : "",
    gaRecordedAt: ga >= 0 ? now.toISOString() : null,
    edd: toThaiDate(p.edd),
    diabetesType: p.diabetesType,
    diagnosedAt: toThaiDate(p.diagnosedAt),
    comorbidities: p.comorbidities,
    drugAllergies: p.drugAllergies ?? "",
    treatmentPlans: p.treatmentPlans,
    consentAt: p.consentAt,
  };
}

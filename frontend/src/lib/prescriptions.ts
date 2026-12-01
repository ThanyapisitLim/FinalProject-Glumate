/**
 * Fictional prescriptions (handoff §9). Dates are relative to today so the demo always looks current.
 * TODO: load Prescription + PrescriptionItem from the API.
 */
import { addDays, startOfDay } from "./format";

export type PrescriptionItem = {
  insulin: string;
  /** e.g. "NPH · ออกฤทธิ์ปานกลาง" */
  kind: string;
  doseUnits: number;
  /** e.g. "ก่อนนอน 21:00" */
  injectTime: string;
  injectSite: string;
};

export type Prescription = {
  id: string;
  doctor: string;
  /** when the doctor changed the dose */
  prescribedAt: Date;
  /** when the patient starts the new plan */
  effectiveFrom: Date;
  items: PrescriptionItem[];
  note: string;
};

const HUMULIN_N = { insulin: "Humulin N", kind: "NPH · ออกฤทธิ์ปานกลาง", injectTime: "ก่อนนอน 21:00", injectSite: "หน้าท้อง" };
const ACTRAPID = { insulin: "Actrapid", kind: "Regular insulin · ออกฤทธิ์สั้น", injectTime: "ก่อนอาหารเช้า 07:00", injectSite: "หน้าท้อง" };

/** Newest first. */
export function getPrescriptions(now: Date): Prescription[] {
  const today = startOfDay(now);
  return [
    {
      id: "rx-3",
      doctor: "พญ.ศิริพร",
      prescribedAt: addDays(today, -2),
      effectiveFrom: today,
      items: [
        { ...HUMULIN_N, doseUnits: 10 },
        { ...ACTRAPID, doseUnits: 4 },
      ],
      note: "ฉีดก่อนนอนทุกคืน เวลาเดิม",
    },
    {
      id: "rx-2",
      doctor: "พญ.ศิริพร",
      prescribedAt: addDays(today, -21),
      effectiveFrom: addDays(today, -20),
      items: [
        { ...HUMULIN_N, doseUnits: 8 },
        { ...ACTRAPID, doseUnits: 4 },
      ],
      note: "เพิ่มยาก่อนอาหารเช้า",
    },
    {
      id: "rx-1",
      doctor: "พญ.ศิริพร",
      prescribedAt: addDays(today, -35),
      effectiveFrom: addDays(today, -34),
      items: [{ ...HUMULIN_N, doseUnits: 8 }],
      note: "เริ่มฉีดอินซูลินก่อนนอน",
    },
  ];
}

"use client";

/**
 * The patient's prescriptions, from /api/prescriptions. Memory only, like auth.ts.
 * Accounts picked in /dev see the fictional ones below (handoff §9).
 */
import { use, useEffect, useMemo, useSyncExternalStore } from "react";
import { getPrescriptions } from "./api";
import { useAccount } from "./auth";
import { addDays, fromIsoDate, startOfDay } from "./format";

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
  /** when it reached the patient (drives the unread dot) */
  createdAt: Date;
  items: PrescriptionItem[];
  note: string;
};

const HUMULIN_N = { insulin: "Humulin N", kind: "NPH · ออกฤทธิ์ปานกลาง", injectTime: "ก่อนนอน 21:00", injectSite: "หน้าท้อง" };
const ACTRAPID = { insulin: "Actrapid", kind: "Regular insulin · ออกฤทธิ์สั้น", injectTime: "ก่อนอาหารเช้า 07:00", injectSite: "หน้าท้อง" };

/** Dates are relative to today so the demo always looks current. */
function demoPrescriptions(): Prescription[] {
  const today = startOfDay(new Date());
  const list: Omit<Prescription, "createdAt">[] = [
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
  return list.map((rx) => ({ ...rx, createdAt: rx.prescribedAt }));
}

let prescriptions: Prescription[] | undefined;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

async function fetchPrescriptions() {
  const rows = await getPrescriptions();
  prescriptions = rows.map((rx) => ({
    ...rx,
    prescribedAt: fromIsoDate(rx.prescribedAt),
    effectiveFrom: fromIsoDate(rx.effectiveFrom),
    createdAt: new Date(rx.createdAt),
  }));
  listeners.forEach((l) => l());
}

const load = () => (loading ??= fetchPrescriptions());

/** Lets error.tsx try again after a failed first load. */
export function resetPrescriptionsLoad() {
  if (!prescriptions) loading = undefined;
}

/**
 * Newest first. Suspends until loaded and checks for new orders on every visit.
 * Call after `useRequirePatient()`.
 */
export function usePrescriptions(): Prescription[] {
  const demo = useAccount()?.demo;
  if (!demo) use(load());
  const real = useSyncExternalStore(
    subscribe,
    () => prescriptions,
    () => undefined,
  );
  const fictional = useMemo(() => (demo ? demoPrescriptions() : []), [demo]);

  useEffect(() => {
    // Keep what is on screen when the backend can't be reached.
    if (!demo) fetchPrescriptions().catch(() => {});
  }, [demo]);

  return demo ? fictional : (real ?? []);
}

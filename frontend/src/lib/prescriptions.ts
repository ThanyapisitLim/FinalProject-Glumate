"use client";

/**
 * The patient's prescriptions, from /api/prescriptions. Memory only, like auth.ts.
 */
import { use, useEffect, useSyncExternalStore } from "react";
import { getPrescriptions } from "./api";
import { fromIsoDate } from "./format";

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
  use(load());
  const current = useSyncExternalStore(
    subscribe,
    () => prescriptions,
    () => undefined,
  );

  useEffect(() => {
    // Keep what is on screen when the backend can't be reached.
    fetchPrescriptions().catch(() => {});
  }, []);

  return current ?? [];
}

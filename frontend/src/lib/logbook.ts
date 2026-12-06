"use client";

/**
 * The patient's test plan, thresholds and readings, from /api/logbook. Memory only, like auth.ts.
 */
import { use, useSyncExternalStore } from "react";
import {
  ApiError,
  deleteReading,
  deleteReadingPhoto,
  getLogbook,
  putReading,
  putReadingPhoto,
  type ApiReading,
} from "./api";
import type { Meal, TestType, Threshold } from "./glucose";
import { t } from "./i18n";

export type Reading = {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  meal: Meal;
  testType: TestType;
  /** "HH:mm" */
  time: string;
  value: number;
  food: string;
  /** image src */
  photo: string | null;
  note: string;
  /** ISO timestamp the patient pressed save (first time), and last edited. `time` above is the test time. */
  recordedAt: string;
  editedAt: string;
};

/** Saved this long after the test time counts as written in later (กรอกย้อนหลัง). */
export const LATE_ENTRY_MIN = 180;

/** Minutes between the test time and when it was first saved; null when saved on time. */
export function lateEntryMinutes(r: Pick<Reading, "date" | "time" | "recordedAt">) {
  const [y, mo, d] = r.date.split("-").map(Number);
  const [h, m] = r.time.split(":").map(Number);
  const late = Math.round((new Date(r.recordedAt).getTime() - new Date(y, mo - 1, d, h, m).getTime()) / 60_000);
  return late >= LATE_ENTRY_MIN ? late : null;
}

/** `rotation` repeats daily from `effectiveFrom` until the next plan starts. */
export type TestPlan = { effectiveFrom: string; rotation: TestType[] };

export type Logbook = {
  /** oldest first */
  plans: TestPlan[];
  thresholds: Record<TestType, Threshold>;
  readings: Reading[];
  /** Slots due before this ISO time are never "ลืมกรอก" (null = no limit). */
  registeredAt: string | null;
};

const fromApi = ({ photoId, createdAt, updatedAt, ...r }: ApiReading): Reading => ({
  ...r,
  photo: photoId ? `/api/readings/${r.id}/photo?v=${photoId}` : null,
  recordedAt: createdAt,
  editedAt: updatedAt,
});

let logbook: Logbook | undefined;
let loading: Promise<void> | undefined;
/** Bumped by every local change, so a slower refresh can't overwrite it. */
let version = 0;
const listeners = new Set<() => void>();

function set(next: Logbook) {
  logbook = next;
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

async function fetchLogbook() {
  const before = version;
  const data = await getLogbook();
  if (version === before) set({ ...data, readings: data.readings.map(fromApi) });
}

function load() {
  if (!loading) {
    loading = fetchLogbook();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshLogbook();
    });
  }
  return loading;
}

/** Lets error.tsx try again after a failed first load. */
export function resetLogbookLoad() {
  if (!logbook) loading = undefined;
}

/** Keeps what is on screen when the backend can't be reached. */
export async function refreshLogbook() {
  if (!logbook) return;
  await fetchLogbook().catch(() => {});
}

/** Suspends until loaded. Call after `useRequirePatient()`. */
export function useLogbook(): Logbook {
  use(load());
  const book = useSyncExternalStore(
    subscribe,
    () => logbook,
    () => undefined,
  );
  if (!book) throw new Error("logbook not loaded");
  return book;
}

export function findReading(book: Logbook, date: string, meal: Meal, testType: TestType) {
  return book.readings.find((r) => r.date === date && r.meal === meal && r.testType === testType);
}

function replace(reading: Reading) {
  if (!logbook) return;
  set({ ...logbook, readings: [...logbook.readings.filter((r) => r.id !== reading.id), reading] });
}

export class PhotoError extends Error {}

/**
 * Adds a reading, replacing any existing one for the same day + meal + test type.
 * The value is saved first: a failed photo throws PhotoError but never loses the value.
 */
export async function saveReading(input: Omit<Reading, "id" | "recordedAt" | "editedAt">): Promise<Reading> {
  const { photo, ...fields } = input;
  let saved = fromApi(await putReading(fields));
  replace(saved);
  if (photo === saved.photo) return saved;
  try {
    if (photo?.startsWith("data:")) saved = fromApi(await putReadingPhoto(saved.id, photo));
    else if (!photo && saved.photo) saved = fromApi(await deleteReadingPhoto(saved.id));
  } catch {
    throw new PhotoError(t("บันทึกค่าน้ำตาลแล้ว แต่จัดการรูปไม่สำเร็จ กดบันทึกอีกครั้งเพื่อลองใหม่"));
  }
  replace(saved);
  return saved;
}

/** Deletes a reading and its photo for good; the slot becomes empty again. */
export async function removeReading(id: string) {
  try {
    await deleteReading(id);
  } catch (e) {
    // Already deleted, e.g. on another device.
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  if (logbook) set({ ...logbook, readings: logbook.readings.filter((r) => r.id !== id) });
}

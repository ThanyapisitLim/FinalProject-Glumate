"use client";

/**
 * The patient's test plan, thresholds and readings, from /api/logbook. Memory only, like auth.ts.
 * Accounts picked in /dev use the fictional readings in `demoDb` instead.
 */
import { use, useMemo, useSyncExternalStore } from "react";
import {
  ApiError,
  deleteReading,
  deleteReadingPhoto,
  getLogbook,
  putReading,
  putReadingPhoto,
  type ApiReading,
} from "./api";
import { useAccount } from "./auth";
import { deleteDemoReading, saveDemoReading, type Db } from "./db";
import { DEFAULT_THRESHOLDS, type Meal, type TestType, type Threshold } from "./glucose";
import { useDb } from "./use-storage";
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
};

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

const fromApi = ({ photoId, ...r }: ApiReading): Reading => ({
  ...r,
  photo: photoId ? `/api/readings/${r.id}/photo?v=${photoId}` : null,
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

const demoLogbook = (db: Db): Logbook => ({
  plans: [{ effectiveFrom: db.scheduleStart, rotation: ["pre", "pp1h", "pp2h"] }],
  thresholds: DEFAULT_THRESHOLDS,
  readings: db.readings.map((r) => ({ ...r, photo: r.photo ?? null })),
  registeredAt: null,
});

/** Suspends until loaded. Call after `useRequirePatient()`. */
export function useLogbook(): Logbook {
  const demo = useAccount()?.demo;
  const db = useDb();
  if (!demo) use(load());
  const real = useSyncExternalStore(
    subscribe,
    () => logbook,
    () => undefined,
  );
  const fictional = useMemo(() => demoLogbook(db), [db]);
  return demo || !real ? fictional : real;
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
export async function saveReading(input: Omit<Reading, "id">, demo?: boolean): Promise<Reading> {
  if (demo) return saveDemoReading(input);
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
export async function removeReading(id: string, demo?: boolean) {
  if (demo) return deleteDemoReading(id);
  try {
    await deleteReading(id);
  } catch (e) {
    // Already deleted, e.g. on another device.
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  if (logbook) set({ ...logbook, readings: logbook.readings.filter((r) => r.id !== id) });
}

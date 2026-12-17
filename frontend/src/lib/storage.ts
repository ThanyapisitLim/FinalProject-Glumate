/**
 * Browser storage. The signed-in patient, their readings, prescriptions and chat are NOT kept here
 * (see auth.ts, logbook.ts, prescriptions.ts, chat.ts). Only call these from browser-only components.
 */
import type { OtpChannel } from "./api";

export const KEYS = {
  pendingLogin: "glumate.pendingLogin",
  /** HN + phone while the patient is away at LINE, linking for the first time (sessionStorage) */
  pendingLink: "glumate.pendingLink",
  /** when the meds page was last opened, for the "คำสั่งยาใหม่" dot (localStorage) */
  medsSeen: "glumate.medsSeen",
  /** "YYYY-MM-DD" the home card last threw confetti, so it celebrates once a day (localStorage) */
  cheered: "glumate.cheered",
} as const;

// Earlier versions kept the profile, HN, phone, demo chat and demo readings here: remove what they left behind.
if (typeof window !== "undefined") {
  try {
    for (const key of ["glumate.session", "glumate.patient", "glumate.demoDb", "glumate.demoDbOwner"]) {
      localStorage.removeItem(key);
    }
    sessionStorage.removeItem("glumate.demoAccount");
  } catch {
    // storage blocked — nothing was saved either
  }
}

export type PendingLogin = {
  hn: string;
  phone: string;
  challengeId: string;
  ref: string;
  /** where the code was sent (null on logins started before this field existed) */
  channel?: OtpChannel | null;
  sentAt: number;
};
/** The patient's id, so a different patient on the same device still gets the dot. */
export type MedsSeen = { patientId: string; at: string };

// --- change notifications, so mounted screens re-read storage (see use-storage.ts) ---
const listeners = new Set<() => void>();

export function subscribeStorage(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange); // other tabs
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Async so a write during render never updates another component mid-render. */
export function notifyStorageChange() {
  queueMicrotask(() => listeners.forEach((l) => l()));
}

function write(store: Storage, key: string, value: unknown) {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked — the app simply won't remember
  }
  notifyStorageChange();
}

export const setPendingLogin = (v: PendingLogin) => write(sessionStorage, KEYS.pendingLogin, v);
export const clearPendingLogin = () => {
  sessionStorage.removeItem(KEYS.pendingLogin);
  notifyStorageChange();
};

export type PendingLink = { hn: string; phone: string };
export const getPendingLink = (): PendingLink | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEYS.pendingLink) ?? "null");
  } catch {
    return null;
  }
};
export const setPendingLink = (v: PendingLink) => write(sessionStorage, KEYS.pendingLink, v);
export const clearPendingLink = () => sessionStorage.removeItem(KEYS.pendingLink);

export const setMedsSeen = (patientId: string) =>
  write(localStorage, KEYS.medsSeen, { patientId, at: new Date().toISOString() } satisfies MedsSeen);

/** Forgets everything stored on this device. */
export function clearDevice() {
  sessionStorage.removeItem(KEYS.pendingLogin);
  sessionStorage.removeItem(KEYS.pendingLink);
  localStorage.removeItem(KEYS.medsSeen);
  localStorage.removeItem(KEYS.cheered);
  notifyStorageChange();
}

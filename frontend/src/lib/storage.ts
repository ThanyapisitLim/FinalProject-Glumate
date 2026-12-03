/**
 * Browser storage. The signed-in patient is NOT kept here (see auth.ts). Readings and chat still
 * live in localStorage (`demoDb`) until they have an API. Only call these from browser-only components.
 */
import type { Patient } from "./patient";

export const KEYS = {
  pendingLogin: "glumate.pendingLogin",
  /** fictional account picked in /dev (sessionStorage, development only) */
  demoAccount: "glumate.demoAccount",
  demoDb: "glumate.demoDb",
  /** patient id (opaque) that `demoDb` belongs to */
  demoDbOwner: "glumate.demoDbOwner",
} as const;

// Earlier versions kept the profile, HN and phone in localStorage: remove what they left behind.
if (typeof window !== "undefined") {
  try {
    localStorage.removeItem("glumate.session");
    localStorage.removeItem("glumate.patient");
  } catch {
    // storage blocked — nothing was saved either
  }
}

export const DEMO_DB_KEY = KEYS.demoDb;

export type PendingLogin = { hn: string; phone: string; challengeId: string; ref: string; sentAt: number };
export type DemoAccount = { hn: string; patient: Patient | null };

function read<T>(store: Storage, key: string): T | null {
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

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
    // storage full or blocked — the prototype simply won't remember
  }
  notifyStorageChange();
}

export const getPendingLogin = () => read<PendingLogin>(sessionStorage, KEYS.pendingLogin);
export const setPendingLogin = (v: PendingLogin) => write(sessionStorage, KEYS.pendingLogin, v);
export const clearPendingLogin = () => {
  sessionStorage.removeItem(KEYS.pendingLogin);
  notifyStorageChange();
};

export const getDemoAccount = () =>
  process.env.NODE_ENV === "production" ? null : read<DemoAccount>(sessionStorage, KEYS.demoAccount);
export const setDemoAccount = (v: DemoAccount) => write(sessionStorage, KEYS.demoAccount, v);
export const clearDemoAccount = () => sessionStorage.removeItem(KEYS.demoAccount);

/** Readings left by a different patient on this device are deleted before anything shows them. */
export function claimDemoDb(patientId: string) {
  try {
    const owner = localStorage.getItem(KEYS.demoDbOwner);
    if (owner && owner !== patientId) localStorage.removeItem(KEYS.demoDb);
    localStorage.setItem(KEYS.demoDbOwner, patientId);
  } catch {
    // storage blocked — there is nothing to share between patients
  }
  notifyStorageChange();
}

/** Forgets everything stored on this device. */
export function clearDevice() {
  sessionStorage.removeItem(KEYS.pendingLogin);
  sessionStorage.removeItem(KEYS.demoAccount);
  localStorage.removeItem(KEYS.demoDb);
  localStorage.removeItem(KEYS.demoDbOwner);
  notifyStorageChange();
}

/** Four-character OTP reference code, e.g. "KQ7M". */
export function makeOtpRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

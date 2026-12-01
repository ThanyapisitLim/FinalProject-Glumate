/**
 * Temporary client-side persistence so the prototype flow works end to end
 * without a backend. Replace with real API calls (OTP, patient profile, readings)
 * once the backend is ready. Only call these from browser-only components.
 */
import type { Patient } from "./patient";

export const KEYS = {
  pendingLogin: "glumate.pendingLogin",
  session: "glumate.session",
  patient: "glumate.patient",
  demoDb: "glumate.demoDb",
} as const;

export const DEMO_DB_KEY = KEYS.demoDb;

export type PendingLogin = { hn: string; phone: string; ref: string; sentAt: number };
export type Session = { hn: string; phone: string };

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

export const getSession = () => read<Session>(localStorage, KEYS.session);
export const setSession = (v: Session) => write(localStorage, KEYS.session, v);

export const getPatient = () => read<Patient>(localStorage, KEYS.patient);
export const setPatient = (v: Patient) => write(localStorage, KEYS.patient, v);
export const clearPatient = () => {
  localStorage.removeItem(KEYS.patient);
  notifyStorageChange();
};

/** Signs out and forgets everything stored on this device. */
export function clearAll() {
  sessionStorage.removeItem(KEYS.pendingLogin);
  localStorage.removeItem(KEYS.session);
  localStorage.removeItem(KEYS.patient);
  localStorage.removeItem(KEYS.demoDb);
  notifyStorageChange();
}

/** Four-character OTP reference code, e.g. "KQ7M". */
export function makeOtpRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

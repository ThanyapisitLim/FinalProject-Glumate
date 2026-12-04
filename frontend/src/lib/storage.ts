/**
 * Browser storage. The signed-in patient, their readings, prescriptions and chat are NOT kept here
 * (see auth.ts, logbook.ts, prescriptions.ts, chat.ts). Only call these from browser-only components.
 */
export const KEYS = {
  pendingLogin: "glumate.pendingLogin",
  /** when the meds page was last opened, for the "คำสั่งยาใหม่" dot (localStorage) */
  medsSeen: "glumate.medsSeen",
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

export type PendingLogin = { hn: string; phone: string; challengeId: string; ref: string; sentAt: number };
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

export const setMedsSeen = (patientId: string) =>
  write(localStorage, KEYS.medsSeen, { patientId, at: new Date().toISOString() } satisfies MedsSeen);

/** Forgets everything stored on this device. */
export function clearDevice() {
  sessionStorage.removeItem(KEYS.pendingLogin);
  localStorage.removeItem(KEYS.medsSeen);
  notifyStorageChange();
}

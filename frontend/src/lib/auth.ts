"use client";

/**
 * Who is signed in, kept in memory only: closing or reloading the tab forgets it, and it is
 * fetched again from /api/me using the HttpOnly cookie. Never write this to localStorage.
 */
import { use, useSyncExternalStore } from "react";
import { ApiError, getMe, logout, toPatient, type Profile } from "./api";
import type { Patient } from "./patient";
import { claimDemoDb, clearDevice, getDemoAccount, setDemoAccount } from "./storage";

export type Account = {
  id: string;
  hn: string;
  /** null = has not completed the register screen */
  patient: Patient | null;
  /** from /dev: no backend session, so nothing is sent to the API */
  demo?: boolean;
};

/** undefined = not loaded yet, null = signed out */
let account: Account | null | undefined;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

function set(next: Account | null) {
  account = next;
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

const fromProfile = (me: Profile): Account => ({
  id: me.id,
  hn: me.hn,
  patient: me.registeredAt ? toPatient(me) : null,
});

async function loadAccount() {
  const demo = getDemoAccount();
  if (demo) return set({ ...demo, id: "demo", demo: true });
  try {
    const me = await getMe();
    claimDemoDb(me.id);
    set(fromProfile(me));
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) set(null);
    else throw e;
  }
}

function load() {
  if (!loading) {
    // Already set when coming from /dev.
    loading = account === undefined ? loadAccount() : Promise.resolve();
    // Back/forward cache can bring back a page that still shows a signed-out patient's data.
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) window.location.reload();
    });
    // Signed out in another tab, or the session expired while this one was in the background.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshAccount();
    });
  }
  return loading;
}

/** Lets error.tsx try again after a failed first load. */
export function resetAccountLoad() {
  if (account === undefined) loading = undefined;
}

/** Re-checks the session. Keeps the current account when the backend can't be reached. */
export async function refreshAccount() {
  const before = account;
  if (!before || before.demo) return;
  try {
    const me = await getMe();
    if (account !== before) return; // saved or signed out meanwhile: this answer is stale
    if (me.id !== before.id) window.location.reload();
    else set(fromProfile(me));
  } catch (e) {
    if (account === before && e instanceof ApiError && e.status === 401) set(null);
  }
}

/** Suspends until the session is known. Call only after `use(browser())`. */
export function useAccount(): Account | null {
  use(load()); // must run on every render, not only while loading
  const current = useSyncExternalStore(
    subscribe,
    () => account,
    () => undefined,
  );
  return current ?? null;
}

export function setProfile(me: Profile) {
  set(fromProfile(me));
}

export function startDemo(hn: string, patient: Patient | null) {
  setDemoAccount({ hn, patient });
  set({ id: "demo", hn, patient, demo: true });
}

/** The API said the session is over: screens redirect to /login. Keeps unsynced readings. */
export const forgetAccount = () => set(null);

/** Forgets everything on this device without touching the cookie. */
export function forgetDevice() {
  clearDevice();
  set(null);
}

/** Ends the session, then wipes this device. Throws (and wipes nothing) if the backend can't be reached. */
export async function signOut() {
  if (!account?.demo) await logout();
  clearDevice();
  // Full page load: drops everything held in memory, including forms on hidden screens.
  window.location.replace("/login");
}

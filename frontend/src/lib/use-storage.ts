"use client";

import { useMemo, useSyncExternalStore } from "react";
import { loadDb, parseDb } from "./db";
import { DEMO_DB_KEY, KEYS, subscribeStorage, type PendingLogin } from "./storage";

/**
 * Raw localStorage value that re-renders on change. Strings compare by value, so the snapshot is stable.
 * Screens stay mounted across navigations (Cache Components keeps them in <Activity>),
 * so they must subscribe rather than read storage once.
 */
export function useStorageItem(key: string) {
  return useSyncExternalStore(
    subscribeStorage,
    () => localStorage.getItem(key),
    () => null,
  );
}

function parse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function usePendingLogin() {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => sessionStorage.getItem(KEYS.pendingLogin),
    () => null,
  );
  return useMemo(() => parse<PendingLogin>(raw), [raw]);
}

/** The demo data store; seeds itself on first use. */
export function useDb() {
  const raw = useStorageItem(DEMO_DB_KEY);
  return useMemo(() => parseDb(raw) ?? loadDb(), [raw]);
}

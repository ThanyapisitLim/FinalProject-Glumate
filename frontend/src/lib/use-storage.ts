"use client";

import { useMemo, useSyncExternalStore } from "react";
import { KEYS, subscribeStorage, type MedsSeen, type PendingLogin } from "./storage";

/*
 * Screens stay mounted across navigations (Cache Components keeps them in <Activity>),
 * so they must subscribe rather than read storage once. Strings compare by value, so the
 * snapshots are stable.
 */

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

export function useMedsSeen() {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => localStorage.getItem(KEYS.medsSeen),
    () => null,
  );
  return useMemo(() => parse<MedsSeen>(raw), [raw]);
}

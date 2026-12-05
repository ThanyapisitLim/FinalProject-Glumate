"use client";

/**
 * A short "it worked" moment after saving or deleting a glucose value: the toast in the main layout says
 * so, and the cell of that reading on the home screen / logbook lights up once. Memory only.
 */
import { useSyncExternalStore } from "react";

/** `leaving`: the toast is sliding out (the last ~0.3 s) */
export type Flash = { kind: "saved" | "deleted"; readingId: string | null; at: number; leaving: boolean };

/** How long the toast and the glow stay. */
export const FLASH_MS = 2600;

let current: Flash | null = null;
const OUT_MS = 320;
let timers: ReturnType<typeof setTimeout>[] = [];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export function flash(kind: Flash["kind"], readingId: string | null = null) {
  timers.forEach(clearTimeout);
  current = { kind, readingId, at: Date.now(), leaving: false };
  emit();
  timers = [
    setTimeout(() => {
      if (current) current = { ...current, leaving: true };
      emit();
    }, FLASH_MS - OUT_MS),
    setTimeout(() => {
      current = null;
      emit();
    }, FLASH_MS),
  ];
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function useFlash(): Flash | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** True while the reading with this id was just saved. */
export function useJustSaved(readingId: string | undefined) {
  const f = useFlash();
  return !!readingId && f?.kind === "saved" && f.readingId === readingId;
}

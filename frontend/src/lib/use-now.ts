"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Current time in ms, re-rendering every `intervalMs`. Returns 0 on the server. */
export function useNow(intervalMs = 60_000) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const id = setInterval(onChange, intervalMs);
      return () => clearInterval(id);
    },
    [intervalMs],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => 0,
  );
}

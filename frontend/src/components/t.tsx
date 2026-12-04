"use client";

import { useSyncExternalStore } from "react";
import { t, thai } from "@/lib/i18n";

const never = () => () => {};

/** t() for components that are also rendered on the server: Thai while hydrating, then the chosen language. */
export const useT = () =>
  useSyncExternalStore(
    never,
    () => t,
    () => thai,
  );

/** Translated text inside a Server Component. */
export function T({ children }: { children: string }) {
  return <>{useT()(children)}</>;
}

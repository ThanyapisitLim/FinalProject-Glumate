"use client";

import { redirect } from "next/navigation";
import { usePatient, useSession } from "./use-storage";

/**
 * Signed-in, registered patient or redirect. Call only from browser-only components
 * (after `use(browser())`), since it reads localStorage.
 */
export function useRequirePatient() {
  const session = useSession();
  const patient = usePatient();
  if (!session) redirect("/login");
  if (!patient || patient.hn !== session.hn) redirect("/register");
  return { session, patient };
}

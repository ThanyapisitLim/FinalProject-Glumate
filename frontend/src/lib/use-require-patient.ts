"use client";

import { redirect } from "next/navigation";
import { useEffect } from "react";
import { refreshAccount, useAccount } from "./auth";

/**
 * Signed-in, registered patient or redirect. Call only from browser-only components
 * (after `use(browser())`). Suspends while the session loads and re-checks it on every visit.
 * This does not protect data — the API does.
 */
export function useRequirePatient() {
  const account = useAccount();

  useEffect(() => {
    refreshAccount();
  }, []);

  if (!account) redirect("/login");
  if (!account.patient) redirect("/register");
  return { id: account.id, patient: account.patient };
}

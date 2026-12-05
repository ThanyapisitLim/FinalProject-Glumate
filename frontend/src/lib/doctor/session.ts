"use client";

/**
 * The signed-in doctor (Google Sign-In, see backend controller/doctor.ts). The session is the HttpOnly
 * glumate_doctor cookie; this only asks the backend who it belongs to.
 */
import { use } from "react";
import { ApiError, request } from "../api";

export type SignedInDoctor = { id: string; name: string; email: string };

export const LOGIN_PAGE = "/doctor/login";

let me: Promise<SignedInDoctor | null> | undefined;

function load() {
  me ??= request<SignedInDoctor>("GET", "/doctor/me").catch((err) => {
    // Not signed in (or the 12-hour session ended): back to the login page.
    if (err instanceof ApiError && err.status === 401) {
      window.location.replace(LOGIN_PAGE);
      return null;
    }
    me = undefined;
    throw err;
  });
  return me;
}

/** Suspends until the session is checked; null while redirecting to the login page. */
export function useSignedInDoctor(): SignedInDoctor | null {
  return use(load());
}

export async function signOut() {
  await request<null>("POST", "/doctor/logout").catch(() => {});
  me = undefined;
  window.location.replace(LOGIN_PAGE);
}

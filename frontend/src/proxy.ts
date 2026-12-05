import { NextResponse, type NextRequest } from "next/server";

/** Same name as the backend's doctor session cookie (backend/src/utils/session.ts). */
const DOCTOR_COOKIE = "glumate_doctor";
const LOGIN_PAGE = "/doctor/login";

/**
 * Guard for the doctor dashboard: no session cookie, no page. This only checks that the cookie is there
 * (the cookie is HttpOnly and signed by the backend); the backend checks it, and the doctor's email in the
 * database, on every /api/doctor call, and a failed check sends the browser back here without the cookie.
 */
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === LOGIN_PAGE) return NextResponse.next();
  if (req.cookies.has(DOCTOR_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL(LOGIN_PAGE, req.url));
}

export const config = {
  matcher: ["/doctor", "/doctor/:path*"],
};

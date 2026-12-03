import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET ?? "";
if (secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");

export const SESSION_COOKIE = "glumate_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
/** กัน token ของผู้ป่วยถูกใช้กับ API แพทย์ในเฟสถัดไป */
const AUDIENCE = "patient";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/",
};

export function setSessionCookie(res: Response, patientId: string) {
  const token = jwt.sign({}, secret, {
    algorithm: "HS256",
    subject: patientId,
    audience: AUDIENCE,
    expiresIn: SESSION_SECONDS,
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** คืน patient id หรือ null ถ้า token ไม่ถูกต้องหรือหมดอายุ */
export function verifySessionToken(token: unknown): string | null {
  if (typeof token !== "string") return null;
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"], audience: AUDIENCE });
    return typeof payload === "object" ? (payload.sub ?? null) : null;
  } catch {
    return null;
  }
}

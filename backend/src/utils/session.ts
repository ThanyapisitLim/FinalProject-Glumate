import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET ?? "";
if (secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");

const base: CookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: "/" };

/**
 * cookie ที่เป็น JWT แต่ละชนิดใช้ audience ของตัวเอง token ผู้ป่วยจึงใช้กับ API แพทย์ไม่ได้ และกลับกัน
 * `sameSite: "lax"` ใช้เฉพาะ cookie ที่ต้องส่งตอน LINE redirect กลับมา (มาจากโดเมนอื่น)
 */
function cookieToken<T extends object>(name: string, audience: string, seconds: number, options: CookieOptions = {}) {
  const opts = { ...base, ...options };
  return {
    name,
    set(res: Response, subject: string, claims = {} as T) {
      const token = jwt.sign(claims, secret, { algorithm: "HS256", subject, audience, expiresIn: seconds });
      res.cookie(name, token, { ...opts, maxAge: seconds * 1000 });
    },
    clear(res: Response) {
      res.clearCookie(name, opts);
    },
    /** null ถ้า token ไม่ถูกต้องหรือหมดอายุ */
    verify(token: unknown): (T & { sub: string }) | null {
      if (typeof token !== "string") return null;
      try {
        const payload = jwt.verify(token, secret, { algorithms: ["HS256"], audience });
        return typeof payload === "object" && payload.sub ? (payload as T & { sub: string }) : null;
      } catch {
        return null;
      }
    },
  };
}

/** session ผู้ป่วย 7 วัน */
export const patientSession = cookieToken("glumate_session", "patient", 7 * 24 * 60 * 60);
/**
 * session แพทย์ 12 ชั่วโมง (1 กะ) · เก็บอีเมลที่ใช้เข้าระบบไว้ด้วย ทุก request ตรวจกับ doctors.email อีกครั้ง
 * (middleware/require-doctor.ts) ผู้ดูแลระบบลบหรือเปลี่ยนอีเมลแล้วจึงหลุดทันที ไม่ต้องรอ session หมดอายุ
 */
export const doctorSession = cookieToken<{ email: string }>("glumate_doctor", "doctor", 12 * 60 * 60);
/** state / nonce / PKCE ระหว่างไปหน้า LINE · subject = state */
export const lineOauth = cookieToken<{ nonce: string; verifier: string }>(
  "glumate_line_oauth",
  "line-oauth",
  10 * 60,
  { sameSite: "lax", path: "/api/line" },
);
/** state / nonce / PKCE ระหว่างไปหน้า Google (login แพทย์) · subject = state */
export const googleOauth = cookieToken<{ nonce: string; verifier: string }>(
  "glumate_google_oauth",
  "google-oauth",
  10 * 60,
  { sameSite: "lax", path: "/api/doctor/google" },
);
/** บัญชี LINE ที่เพิ่งยืนยัน รอผูกกับ HN ที่คลินิก · subject = LINE user id */
export const lineLink = cookieToken<{ name: string; picture: string | null }>(
  "glumate_line_link",
  "line-link",
  30 * 60,
  { path: "/api" },
);

// ชื่อเดิมที่ส่วนอื่นใช้อยู่
export const SESSION_COOKIE = patientSession.name;
export const setSessionCookie = (res: Response, patientId: string) => patientSession.set(res, patientId);
export const clearSessionCookie = (res: Response) => patientSession.clear(res);
export const verifySessionToken = (token: unknown) => patientSession.verify(token)?.sub ?? null;

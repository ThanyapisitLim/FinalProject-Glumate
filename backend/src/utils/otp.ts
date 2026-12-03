/**
 * OTP เก็บในหน่วยความจำ: หายเมื่อ restart และใช้ได้กับ backend instance เดียว
 * ถ้าจะรันหลาย instance ต้องย้ายไปเก็บใน DB หรือ Redis
 */
import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http-error.js";

const TTL_MS = 5 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type Challenge = {
  /** null = HN กับเบอร์ไม่ตรงกับใคร ยืนยันไม่มีทางผ่าน */
  patientId: string | null;
  account: string;
  code: string;
  attempts: number;
  expiresAt: number;
};

const challenges = new Map<string, Challenge>();
/** เวลาที่ขอ OTP ของแต่ละคู่ HN + เบอร์ ภายใน WINDOW_MS */
const requests = new Map<string, number[]>();

function purge(now: number) {
  for (const [id, c] of challenges) if (c.expiresAt <= now) challenges.delete(id);
  for (const [account, times] of requests) {
    if (times[times.length - 1] <= now - WINDOW_MS) requests.delete(account);
  }
}

/** นับทุกคำขอ ไม่ว่าจะมีผู้ป่วยจริงหรือไม่ เพื่อไม่ให้เดาได้ว่าใครเป็นผู้ป่วย */
export function checkRequestLimit(account: string) {
  const now = Date.now();
  purge(now);
  const recent = (requests.get(account) ?? []).filter((t) => t > now - WINDOW_MS);
  if (recent.length && now - recent[recent.length - 1] < RESEND_MS) {
    throw new HttpError(429, "เพิ่งขอรหัสไป กรุณารอ 1 นาทีแล้วลองใหม่");
  }
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    throw new HttpError(429, "ขอรหัสบ่อยเกินไป กรุณาลองใหม่ใน 1 ชั่วโมง");
  }
  requests.set(account, [...recent, now]);
}

export function createChallenge(account: string, patientId: string | null) {
  // รหัสใหม่ทำให้รหัสเก่าของบัญชีเดียวกันใช้ไม่ได้
  for (const [id, c] of challenges) if (c.account === account) challenges.delete(id);
  const challengeId = randomUUID();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const ref = Array.from({ length: 4 }, () => REF_CHARS[randomInt(REF_CHARS.length)]).join("");
  challenges.set(challengeId, { patientId, account, code, attempts: 0, expiresAt: Date.now() + TTL_MS });
  return { challengeId, code, ref };
}

/** คืน patient id ถ้ารหัสถูก (ใช้ได้ครั้งเดียว) ไม่อย่างนั้นคืน null */
export function verifyChallenge(challengeId: string, code: string): string | null {
  const c = challenges.get(challengeId);
  if (!c) return null;
  if (c.expiresAt <= Date.now() || c.attempts >= MAX_ATTEMPTS) {
    challenges.delete(challengeId);
    return null;
  }
  c.attempts += 1;
  if (!c.patientId || !timingSafeEqual(Buffer.from(c.code), Buffer.from(code))) return null;
  challenges.delete(challengeId);
  return c.patientId;
}

const devLog = process.env.OTP_DEV_LOG === "true" && process.env.NODE_ENV !== "production";

export function assertOtpDelivery() {
  if (!devLog) throw new HttpError(503, "ยังไม่เปิดให้ส่งรหัส OTP กรุณาติดต่อคลินิก");
}

/** TODO: ส่ง SMS จริงเมื่อเลือกผู้ให้บริการแล้ว */
export function deliverOtp(ref: string, code: string) {
  console.log(`[dev only] OTP ref ${ref}: ${code}`);
}

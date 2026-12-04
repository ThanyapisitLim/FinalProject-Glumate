/**
 * OTP เก็บในหน่วยความจำ: หายเมื่อ restart และใช้ได้กับ backend instance เดียว
 * ถ้าจะรันหลาย instance ต้องย้ายไปเก็บใน DB หรือ Redis
 *
 * มี 2 แบบ:
 * - login: ส่งรหัสทางช่องทางที่ตั้งใน OTP_CHANNEL (log ตอน dev / line)
 * - link: ผูก LINE ครั้งแรกที่คลินิก รหัสไม่ถูกส่งไปไหน แต่ขึ้นใน dashboard ของแพทย์เจ้าของไข้
 */
import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http-error.js";
import { lineMessagingEnabled, pushText } from "./line.js";

const TTL_MS = 5 * 60 * 1000;
/** ผูก LINE: ให้เวลาแพทย์เปิด dashboard แล้วบอกรหัส */
const LINK_TTL_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type LinkRequest = { lineUserId: string; lineName: string; linePicture: string | null };

type Challenge = {
  /** null = HN กับเบอร์ไม่ตรงกับใคร ยืนยันไม่มีทางผ่าน */
  patientId: string | null;
  account: string;
  code: string;
  ref: string;
  attempts: number;
  expiresAt: number;
  /** มีเฉพาะคำขอผูก LINE */
  link?: LinkRequest;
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

/** `account` แยกตามแบบด้วย เช่น "login:HN|เบอร์" กับ "link:HN|เบอร์" */
export function createChallenge(account: string, patientId: string | null, link?: LinkRequest) {
  // รหัสใหม่ทำให้รหัสเก่าของบัญชีเดียวกันใช้ไม่ได้
  for (const [id, c] of challenges) if (c.account === account) challenges.delete(id);
  const challengeId = randomUUID();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const ref = Array.from({ length: 4 }, () => REF_CHARS[randomInt(REF_CHARS.length)]).join("");
  const ttl = link ? LINK_TTL_MS : TTL_MS;
  challenges.set(challengeId, { patientId, account, code, ref, attempts: 0, expiresAt: Date.now() + ttl, link });
  return { challengeId, code, ref };
}

/**
 * คืนคำขอที่ยืนยันสำเร็จ (ใช้ได้ครั้งเดียว) ไม่อย่างนั้นคืน null
 * `lineUserId`: คำขอผูก LINE ต้องยืนยันจากบัญชี LINE เดียวกับที่ขอ
 */
export function verifyChallenge(challengeId: string, code: string, lineUserId?: string) {
  const c = challenges.get(challengeId);
  if (!c) return null;
  if (c.expiresAt <= Date.now() || c.attempts >= MAX_ATTEMPTS) {
    challenges.delete(challengeId);
    return null;
  }
  c.attempts += 1;
  if (!c.patientId || !timingSafeEqual(Buffer.from(c.code), Buffer.from(code))) return null;
  if (c.link?.lineUserId !== lineUserId) return null;
  challenges.delete(challengeId);
  return { patientId: c.patientId, link: c.link };
}

/** คำขอผูก LINE ที่ยังรออยู่ของผู้ป่วยกลุ่มนี้ ไว้แสดงใน dashboard แพทย์ */
export function pendingLinkRequests(patientIds: Set<string>) {
  const now = Date.now();
  purge(now);
  return [...challenges.values()]
    .filter((c) => c.link && c.patientId && patientIds.has(c.patientId) && c.attempts < MAX_ATTEMPTS)
    .map((c) => ({
      patientId: c.patientId as string,
      code: c.code,
      ref: c.ref,
      expiresAt: new Date(c.expiresAt).toISOString(),
      lineName: c.link!.lineName,
      linePicture: c.link!.linePicture,
    }));
}

export type OtpChannel = "log" | "line";

function configuredChannel(): OtpChannel | null {
  // OTP_DEV_LOG=true เป็นชื่อเดิมของ OTP_CHANNEL=log
  const name = process.env.OTP_CHANNEL || (process.env.OTP_DEV_LOG === "true" ? "log" : "");
  if (name === "log" && process.env.NODE_ENV !== "production") return "log";
  if (name === "line" && lineMessagingEnabled()) return "line";
  if (name) console.error(`OTP_CHANNEL=${name} is not available; logins will answer 503`);
  return null;
}

/** ตั้งใน .env · เปลี่ยนช่องทางได้โดยไม่ต้องแก้หน้าจอ (เพิ่ม "sms" ได้ในอนาคต) */
export const otpChannel = configuredChannel();

/** OTP_DEV_LOG=true นอก production: พิมพ์ทุกรหัสลง terminal ด้วย (รวมรหัสเชื่อม LINE) ไว้ทดสอบเอง */
const devLog = process.env.OTP_DEV_LOG === "true" && process.env.NODE_ENV !== "production";

export function devLogCode(kind: "login" | "link", hn: string, ref: string, code: string, force = false) {
  if (devLog || force) console.log(`[dev only] ${kind === "link" ? "LINE link code" : "OTP"} HN ${hn} ref ${ref}: ${code}`);
}

export function assertOtpDelivery() {
  if (!otpChannel) throw new HttpError(503, "ยังไม่เปิดให้ส่งรหัส OTP กรุณาติดต่อคลินิก");
}

/**
 * ไม่รอผลการส่ง: ถ้ารอ คำตอบของ HN ที่มีจริงจะช้ากว่า HN ที่ไม่มี แล้วเดาได้ว่าใครเป็นผู้ป่วย
 * ผู้ป่วยที่ยังไม่ผูก LINE จะไม่ได้รับรหัส (ต้องไปผูกที่คลินิกก่อน)
 */
export function deliverOtp(to: { lineUserId: string | null }, hn: string, ref: string, code: string) {
  // OTP_CHANNEL=log เปิดได้เฉพาะนอก production อยู่แล้ว (configuredChannel)
  devLogCode("login", hn, ref, code, otpChannel === "log");
  if (otpChannel === "line" && to.lineUserId) {
    const text = `รหัส OTP Glumate: ${code}\nRef: ${ref} · ใช้ได้ 5 นาที\nห้ามบอกรหัสนี้กับผู้อื่น รวมถึงเจ้าหน้าที่`;
    pushText(to.lineUserId, text).catch((err: Error) => console.error("OTP push to LINE failed:", err.message));
  }
}

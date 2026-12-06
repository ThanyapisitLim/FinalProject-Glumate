/**
 * รหัส OTP เก็บใน DB (ตาราง otp_challenges / otp_requests, migration 004) ทุก backend จึงเห็นรหัสชุดเดียวกัน
 * และรหัสไม่หายเมื่อ restart
 *
 * มี 2 แบบ:
 * - login: ส่งรหัสทางช่องทางที่ตั้งใน OTP_CHANNEL (log ตอน dev / line) · เก็บแค่ HMAC ของรหัส
 * - link: ผูก LINE ครั้งแรกที่คลินิก รหัสไม่ถูกส่งไปไหน แต่ขึ้นใน dashboard ของแพทย์เจ้าของไข้
 *   จึงต้องเก็บรหัสจริงไว้ด้วย (หมดอายุใน 10 นาที)
 */
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { pool } from "../db/pool.js";
import { transaction } from "../db/transaction.js";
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

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET is not set");
const hmac = (purpose: string, value: string) => createHmac("sha256", secret).update(`${purpose}:${value}`).digest("hex");
const accountHash = (account: string) => hmac("otp-account", account);
const codeHash = (challengeId: string, code: string) => hmac("otp-code", `${challengeId}:${code}`);

/** ลบรหัสที่หมดอายุและคำขอที่พ้นช่วงนับแล้ว · เรียกตอนขอรหัสใหม่ ไม่ต้องมี job แยก */
async function purge() {
  await pool.query("DELETE FROM otp_challenges WHERE expires_at <= now()");
  await pool.query("DELETE FROM otp_requests WHERE requested_at <= now() - $1 * interval '1 millisecond'", [WINDOW_MS]);
}

/** นับทุกคำขอ ไม่ว่าจะมีผู้ป่วยจริงหรือไม่ เพื่อไม่ให้เดาได้ว่าใครเป็นผู้ป่วย */
export async function checkRequestLimit(account: string) {
  await purge();
  const hash = accountHash(account);
  await transaction(async (c) => {
    // กันสองคำขอพร้อมกันนับผ่านทั้งคู่ (คนละ backend ก็ล็อกร่วมกัน)
    await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [hash]);
    const { rows } = await c.query<{ count: number; last_ms: number | null }>(
      `SELECT count(*)::int AS count, (extract(epoch FROM now() - max(requested_at)) * 1000)::float AS last_ms
         FROM otp_requests
        WHERE account_hash = $1 AND requested_at > now() - $2 * interval '1 millisecond'`,
      [hash, WINDOW_MS],
    );
    const { count, last_ms } = rows[0];
    if (last_ms !== null && last_ms < RESEND_MS) {
      throw new HttpError(429, "เพิ่งขอรหัสไป กรุณารอ 1 นาทีแล้วลองใหม่");
    }
    if (count >= MAX_REQUESTS_PER_WINDOW) {
      throw new HttpError(429, "ขอรหัสบ่อยเกินไป กรุณาลองใหม่ใน 1 ชั่วโมง");
    }
    await c.query("INSERT INTO otp_requests (account_hash) VALUES ($1)", [hash]);
  });
}

/** `account` แยกตามแบบด้วย เช่น "login:HN|เบอร์" กับ "link:HN|เบอร์" */
export async function createChallenge(account: string, patientId: string | null, link?: LinkRequest) {
  const challengeId = randomUUID();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const ref = Array.from({ length: 4 }, () => REF_CHARS[randomInt(REF_CHARS.length)]).join("");
  const ttl = link ? LINK_TTL_MS : TTL_MS;
  const hash = accountHash(account);
  await transaction(async (c) => {
    // รหัสใหม่ทำให้รหัสเก่าของบัญชีเดียวกันใช้ไม่ได้
    await c.query("DELETE FROM otp_challenges WHERE account_hash = $1", [hash]);
    await c.query(
      `INSERT INTO otp_challenges
         (id, account_hash, patient_id, code_hash, link_code, ref, expires_at, link_line_user_id, link_line_name, link_line_picture)
       VALUES ($1, $2, $3, $4, $5, $6, now() + $7 * interval '1 millisecond', $8, $9, $10)`,
      [
        challengeId,
        hash,
        patientId,
        codeHash(challengeId, code),
        link ? code : null,
        ref,
        ttl,
        link?.lineUserId ?? null,
        link?.lineName ?? null,
        link?.linePicture ?? null,
      ],
    );
  });
  return { challengeId, code, ref };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * คืนคำขอที่ยืนยันสำเร็จ (ใช้ได้ครั้งเดียว) ไม่อย่างนั้นคืน null
 * `lineUserId`: คำขอผูก LINE ต้องยืนยันจากบัญชี LINE เดียวกับที่ขอ
 */
export async function verifyChallenge(challengeId: string, code: string, lineUserId?: string) {
  if (!UUID.test(challengeId)) return null;
  // นับครั้งก่อนเทียบรหัส · ครบ MAX_ATTEMPTS หรือหมดอายุแล้วจะไม่ได้แถวกลับมา
  const { rows } = await pool.query<{ patientId: string | null; codeHash: string; lineUserId: string | null }>(
    `UPDATE otp_challenges SET attempts = attempts + 1
      WHERE id = $1 AND expires_at > now() AND attempts < $2
      RETURNING patient_id AS "patientId", code_hash AS "codeHash", link_line_user_id AS "lineUserId"`,
    [challengeId, MAX_ATTEMPTS],
  );
  const c = rows[0];
  if (!c?.patientId) return null;
  if (!timingSafeEqual(Buffer.from(c.codeHash), Buffer.from(codeHash(challengeId, code)))) return null;
  if ((c.lineUserId ?? undefined) !== lineUserId) return null;
  // ใช้ได้ครั้งเดียว: ถ้ายืนยันพร้อมกันสองครั้ง จะมีแค่ครั้งที่ลบได้ที่ผ่าน
  const used = await pool.query("DELETE FROM otp_challenges WHERE id = $1", [challengeId]);
  if (used.rowCount !== 1) return null;
  return { patientId: c.patientId };
}

/** คำขอผูก LINE ที่ยังรออยู่ของผู้ป่วยกลุ่มนี้ ไว้แสดงใน dashboard แพทย์ */
export async function pendingLinkRequests(patientIds: string[]) {
  if (!patientIds.length) return [];
  const { rows } = await pool.query<{
    patientId: string;
    code: string;
    ref: string;
    expiresAt: Date;
    lineName: string;
    linePicture: string | null;
  }>(
    `SELECT patient_id AS "patientId", link_code AS code, ref, expires_at AS "expiresAt",
            link_line_name AS "lineName", link_line_picture AS "linePicture"
       FROM otp_challenges
      WHERE link_code IS NOT NULL AND patient_id = ANY($1::uuid[]) AND expires_at > now() AND attempts < $2
      ORDER BY created_at`,
    [patientIds, MAX_ATTEMPTS],
  );
  return rows.map((r) => ({ ...r, expiresAt: r.expiresAt.toISOString() }));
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
    const text = [
      "Glumate Verification ♡",
      "",
      `รหัส OTP: ${code}`,
      `Reference: ${ref}`,
      "",
      "รหัสนี้สามารถใช้งานได้ภายใน 5 นาที",
      "กรุณาอย่าเปิดเผยรหัส OTP นี้ให้ผู้อื่นทราบ",
      "",
      "Glumate ขอขอบคุณที่ไว้วางใจใช้บริการค่ะ",
    ].join("\n");
    pushText(to.lineUserId, text).catch((err: Error) => console.error("OTP push to LINE failed:", err.message));
  }
}

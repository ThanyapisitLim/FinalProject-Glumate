import type { RequestHandler } from "express";
import { findPatientByLogin, getProfile, isPatientDisabled } from "../model/patient.js";
import { accountDisabled, HttpError } from "../utils/http-error.js";
import { lineLoginEnabled } from "../utils/line.js";
import {
  assertOtpDelivery,
  checkRequestLimit,
  createChallenge,
  deliverOtp,
  otpChannel,
  verifyChallenge,
} from "../utils/otp.js";
import { clearSessionCookie, setSessionCookie } from "../utils/session.js";

export function parseLogin(body: unknown) {
  const { hn, phone } = (body ?? {}) as Record<string, unknown>;
  if (typeof hn !== "string" || !hn.trim() || hn.length > 50 || typeof phone !== "string" || !/^0\d{9}$/.test(phone)) {
    throw new HttpError(400, "HN หรือเบอร์โทรไม่ถูกต้อง");
  }
  return { hn: hn.trim(), phone };
}

/**
 * HN + เบอร์ → ถ้าผูก LINE แล้ว ส่ง OTP (next: "otp") ถ้ายังไม่ผูก ให้ไปผูก LINE ก่อน (next: "line")
 * ผูกครั้งแรกต้องใช้รหัสที่ขึ้นใน dashboard แพทย์ (controller/line.ts) คนที่แค่รู้ HN + เบอร์จึงผูกแทนไม่ได้
 * HN ที่ไม่มีอยู่ตอบเหมือนผู้ป่วยที่ยังไม่ผูก · ผู้ที่รู้ทั้ง HN และเบอร์จะรู้ได้แค่ว่าผูก LINE แล้วหรือยัง
 * และถูกแพทย์ปิดใช้งานหรือไม่ (ตอบ 403 ไม่ส่งรหัส)
 */
export const requestOtp: RequestHandler = async (req, res) => {
  const { hn, phone } = parseLogin(req.body);
  const patient = await findPatientByLogin(hn, phone);
  if (patient?.disabled) throw accountDisabled();
  // ยังไม่ได้ตั้ง LINE Login (เช่นตอน dev): ทุกคนใช้ OTP ตาม OTP_CHANNEL
  if (!patient?.lineUserId && lineLoginEnabled()) {
    res.json({ next: "line" });
    return;
  }
  assertOtpDelivery();
  const account = `login:${hn}|${phone}`;
  await checkRequestLimit(account);
  const { challengeId, code, ref } = await createChallenge(account, patient?.id ?? null);
  if (patient) deliverOtp(patient, hn, ref, code);
  res.json({ next: "otp", challengeId, ref, channel: otpChannel });
};

export const verifyOtp: RequestHandler = async (req, res) => {
  const { challengeId, code } = req.body ?? {};
  if (typeof challengeId !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    throw new HttpError(400, "รหัส OTP ไม่ถูกต้อง");
  }
  const patientId = (await verifyChallenge(challengeId, code))?.patientId;
  const profile = patientId && (await getProfile(patientId));
  if (!patientId || !profile) {
    throw new HttpError(401, "รหัสไม่ถูกต้องหรือหมดอายุ ถ้าไม่ได้รับรหัส ให้ตรวจ HN และเบอร์โทรอีกครั้ง");
  }
  // แพทย์ปิดใช้งานระหว่างที่รอกรอกรหัส
  if (await isPatientDisabled(patientId)) throw accountDisabled();
  setSessionCookie(res, patientId);
  res.json(profile);
};

export const logout: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};

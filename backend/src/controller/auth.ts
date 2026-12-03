import type { RequestHandler } from "express";
import { findPatientIdByLogin, getProfile } from "../model/patient.js";
import { HttpError } from "../utils/http-error.js";
import {
  assertOtpDelivery,
  checkRequestLimit,
  createChallenge,
  deliverOtp,
  verifyChallenge,
} from "../utils/otp.js";
import { clearSessionCookie, setSessionCookie } from "../utils/session.js";

/** ตอบเหมือนกันทั้งกรณีมีและไม่มีผู้ป่วย เพื่อไม่เปิดเผยว่าใครเป็นผู้ป่วยของคลินิก */
export const requestOtp: RequestHandler = async (req, res) => {
  const { hn, phone } = req.body ?? {};
  if (typeof hn !== "string" || !hn.trim() || hn.length > 50 || typeof phone !== "string" || !/^0\d{9}$/.test(phone)) {
    throw new HttpError(400, "HN หรือเบอร์โทรไม่ถูกต้อง");
  }
  assertOtpDelivery();
  const account = `${hn.trim()}|${phone}`;
  checkRequestLimit(account);
  const patientId = await findPatientIdByLogin(hn.trim(), phone);
  const { challengeId, code, ref } = createChallenge(account, patientId);
  if (patientId) deliverOtp(ref, code);
  res.json({ challengeId, ref });
};

export const verifyOtp: RequestHandler = async (req, res) => {
  const { challengeId, code } = req.body ?? {};
  if (typeof challengeId !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    throw new HttpError(400, "รหัส OTP ไม่ถูกต้อง");
  }
  const patientId = verifyChallenge(challengeId, code);
  const profile = patientId && (await getProfile(patientId));
  if (!patientId || !profile) {
    throw new HttpError(401, "รหัสไม่ถูกต้องหรือหมดอายุ ถ้าไม่ได้รับรหัส ให้ตรวจ HN และเบอร์โทรอีกครั้ง");
  }
  setSessionCookie(res, patientId);
  res.json(profile);
};

export const logout: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};

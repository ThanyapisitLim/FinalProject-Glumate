import type { RequestHandler } from "express";
import { isPatientDisabled } from "../model/patient.js";
import { HttpError } from "../utils/http-error.js";
import { clearSessionCookie, SESSION_COOKIE, verifySessionToken } from "../utils/session.js";

/**
 * ต้อง login แล้ว และยังใช้งานได้อยู่ (ตรวจ patients.disabled ทุก request)
 * แพทย์ปิดใช้งาน หรือผู้ป่วยถูกลบ = ลบ cookie แล้วตอบ 401 แอปจะพากลับไปหน้า login ทันที ไม่ต้องรอ session หมดอายุ
 * patient id อยู่ที่ res.locals.patientId
 */
export const requirePatient: RequestHandler = async (req, res, next) => {
  const patientId = verifySessionToken(req.cookies[SESSION_COOKIE]);
  if (!patientId) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const disabled = await isPatientDisabled(patientId);
  if (disabled !== false) {
    clearSessionCookie(res);
    throw new HttpError(401, disabled ? "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อคลินิก" : "กรุณาเข้าสู่ระบบใหม่");
  }
  res.locals.patientId = patientId;
  next();
};

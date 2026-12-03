import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";
import { SESSION_COOKIE, verifySessionToken } from "../utils/session.js";

/** ต้อง login แล้ว · patient id อยู่ที่ res.locals.patientId */
export const requirePatient: RequestHandler = (req, res, next) => {
  const patientId = verifySessionToken(req.cookies[SESSION_COOKIE]);
  if (!patientId) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.locals.patientId = patientId;
  next();
};

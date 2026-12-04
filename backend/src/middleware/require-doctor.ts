import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";
import { doctorSession } from "../utils/session.js";

/** ต้อง login แพทย์แล้ว · doctor id อยู่ที่ res.locals.doctorId */
export const requireDoctor: RequestHandler = (req, res, next) => {
  const doctor = doctorSession.verify(req.cookies[doctorSession.name]);
  if (!doctor) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.locals.doctorId = doctor.sub;
  next();
};

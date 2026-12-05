import type { RequestHandler } from "express";
import { getDoctor } from "../model/doctor.js";
import { HttpError } from "../utils/http-error.js";
import { doctorSession } from "../utils/session.js";

/**
 * ต้อง login แพทย์แล้ว และยังเป็นแพทย์ในระบบด้วยอีเมลเดิม (ตรวจกับ doctors.email ทุก request)
 * ไม่ผ่าน = ลบ cookie แล้วตอบ 401 หน้าเว็บจะพากลับไปหน้า login · doctor id อยู่ที่ res.locals.doctorId
 */
export const requireDoctor: RequestHandler = async (req, res, next) => {
  const session = doctorSession.verify(req.cookies[doctorSession.name]);
  const doctor = session ? await getDoctor(session.sub) : null;
  if (!session || !doctor || !doctor.email || doctor.email !== session.email) {
    doctorSession.clear(res);
    throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  }
  res.locals.doctorId = doctor.id;
  res.locals.doctor = doctor;
  next();
};

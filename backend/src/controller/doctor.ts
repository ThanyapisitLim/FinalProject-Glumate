import type { RequestHandler } from "express";
import { findDoctorByEmail, getDoctor, listPatients, unlinkLine } from "../model/doctor.js";
import { HttpError } from "../utils/http-error.js";
import { pendingLinkRequests } from "../utils/otp.js";
import { verifyPassword } from "../utils/password.js";
import { doctorSession } from "../utils/session.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
/** รหัสผิดติดกันต่ออีเมล (หน่วยความจำ: หายเมื่อ restart เหมือน OTP) */
const fails = new Map<string, number[]>();

export const doctorLogin: RequestHandler = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || email.length > 255 || password.length > 200) {
    throw new HttpError(400, "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }
  const key = email.trim().toLowerCase();
  const now = Date.now();
  const recent = (fails.get(key) ?? []).filter((t) => t > now - FAIL_WINDOW_MS);
  if (recent.length >= MAX_FAILS) throw new HttpError(429, "ลองผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่");

  const doctor = await findDoctorByEmail(key);
  // ตรวจรหัสเสมอแม้ไม่พบอีเมล เวลาตอบจึงไม่บอกว่าอีเมลไหนมีอยู่
  const ok = await verifyPassword(password, doctor?.passwordHash ?? null);
  if (!doctor || !ok) {
    fails.set(key, [...recent, now]);
    throw new HttpError(401, "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }
  fails.delete(key);
  doctorSession.set(res, doctor.id);
  res.json({ id: doctor.id, name: doctor.name, email: doctor.email });
};

export const doctorLogout: RequestHandler = (_req, res) => {
  doctorSession.clear(res);
  res.status(204).end();
};

export const getDoctorMe: RequestHandler = async (_req, res) => {
  const doctor = await getDoctor(res.locals.doctorId);
  if (!doctor) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.json(doctor);
};

export const getDoctorPatients: RequestHandler = async (_req, res) => {
  res.json(await listPatients(res.locals.doctorId));
};

/** รหัสผูก LINE ที่รออยู่ เฉพาะผู้ป่วยของแพทย์คนนี้ · หน้า dashboard ดึงซ้ำทุกไม่กี่วินาที */
export const getLinkRequests: RequestHandler = async (_req, res) => {
  const patients = await listPatients(res.locals.doctorId);
  const byId = new Map(patients.map((p) => [p.id, p]));
  const requests = pendingLinkRequests(new Set(byId.keys())).map((r) => ({
    ...r,
    hn: byId.get(r.patientId)?.hn,
    patientName: byId.get(r.patientId)?.name ?? null,
  }));
  res.json(requests);
};

/** ผู้ป่วยเปลี่ยนหรือทำบัญชี LINE หาย: ยกเลิกแล้วผูกใหม่ที่คลินิก */
export const deletePatientLine: RequestHandler = async (req, res) => {
  const { id } = req.params;
  if (typeof id !== "string" || !UUID.test(id) || !(await unlinkLine(res.locals.doctorId, id))) {
    throw new HttpError(404, "ไม่พบข้อมูล");
  }
  res.status(204).end();
};

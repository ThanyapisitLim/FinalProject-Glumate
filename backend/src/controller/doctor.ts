import type { RequestHandler } from "express";
import { findDoctorByEmail, listPatients, unlinkLine } from "../model/doctor.js";
import { finishGoogleLogin, googleLoginEnabled, startGoogleLogin } from "../utils/google.js";
import { HttpError } from "../utils/http-error.js";
import { pendingLinkRequests } from "../utils/otp.js";
import { doctorSession, googleOauth } from "../utils/session.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const LOGIN_PAGE = "/doctor/login";

/** GET /api/doctor/google/login → หน้าเลือกบัญชี Google */
export const startDoctorGoogleLogin: RequestHandler = (_req, res) => {
  if (!googleLoginEnabled()) return res.redirect(303, `${LOGIN_PAGE}?error=unavailable`);
  const { state, nonce, verifier, url } = startGoogleLogin();
  googleOauth.set(res, state, { nonce, verifier });
  res.redirect(303, url);
};

/**
 * GET /api/doctor/google/callback · Google ส่งกลับมา
 * เข้าได้เฉพาะอีเมลที่ตรงกับแพทย์ใน DB · อีเมลอื่นได้ error=not_allowed และไม่สร้างบัญชีให้
 */
export const doctorGoogleCallback: RequestHandler = async (req, res) => {
  const pending = googleOauth.verify(req.cookies[googleOauth.name]);
  googleOauth.clear(res);
  const { code, state, error } = req.query;
  if (error) return res.redirect(303, `${LOGIN_PAGE}?error=cancelled`);
  if (!pending || typeof state !== "string" || state !== pending.sub || typeof code !== "string") {
    return res.redirect(303, `${LOGIN_PAGE}?error=expired`);
  }
  let email: string;
  try {
    email = (await finishGoogleLogin(code, pending.verifier, pending.nonce)).email;
  } catch (err) {
    console.error("Google login failed:", (err as Error).message);
    return res.redirect(303, `${LOGIN_PAGE}?error=failed`);
  }
  const doctor = await findDoctorByEmail(email);
  if (!doctor) return res.redirect(303, `${LOGIN_PAGE}?error=not_allowed`);
  doctorSession.set(res, doctor.id, { email: doctor.email });
  // ไม่ redirect ตรง: cookie session เป็น SameSite=Strict จึงไม่ถูกส่งไปกับ redirect ที่เริ่มจากหน้า Google
  // หน้านี้พาไป /doctor ต่อจากโดเมนเราเอง cookie จึงไปด้วย และ guard (frontend proxy.ts) เห็นว่าเข้าระบบแล้ว
  res.type("html").send(
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/doctor">' +
      '<title>Glumate</title><a href="/doctor">เข้าสู่ Dashboard</a>',
  );
};

export const doctorLogout: RequestHandler = (_req, res) => {
  doctorSession.clear(res);
  res.status(204).end();
};

/** แพทย์ที่ requireDoctor ตรวจกับ DB แล้ว */
export const getDoctorMe: RequestHandler = (_req, res) => {
  res.json(res.locals.doctor);
};

/** รหัสผูก LINE ที่รออยู่ เฉพาะผู้ป่วยของแพทย์คนนี้ · หน้า dashboard ดึงซ้ำทุกไม่กี่วินาที */
export const getLinkRequests: RequestHandler = async (_req, res) => {
  const patients = await listPatients(res.locals.doctorId);
  const byId = new Map(patients.map((p) => [p.id, p]));
  const requests = (await pendingLinkRequests([...byId.keys()])).map((r) => ({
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

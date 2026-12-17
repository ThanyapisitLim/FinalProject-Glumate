/**
 * Dashboard แพทย์: ผู้ป่วยในความดูแล · ทุก route ผ่าน requireDoctor แล้ว
 * route ที่มี :id ผ่าน requireOwnPatient ด้วย ผู้ป่วยของแพทย์คนอื่นได้ 404 เหมือนไม่มีอยู่
 */
import type { RequestHandler } from "express";
import {
  createDoctorMessage,
  createPatient,
  createPrescription,
  deletePendingPatient,
  isDoctorsPatient,
  listDoctorPatients,
  markPatientMessagesRead,
  setPatientDisabled,
  updatePendingPatient,
} from "../model/doctor-patient.js";
import { getAttachmentKey, listMessages } from "../model/message.js";
import { exportDoctorPatients } from "../model/export.js";
import { getProfile, isPatientDisabled } from "../model/patient.js";
import { listPrescriptions } from "../model/prescription.js";
import { getPhotoKey, listReadings } from "../model/reading.js";
import { getTestPlans, getThresholds } from "../model/test-plan.js";
import { bangkokDate } from "../utils/dates.js";
import { HttpError } from "../utils/http-error.js";
import { parseMessageForm } from "../utils/message-input.js";
import { chatPhotos, foodPhotos } from "../utils/photo-storage.js";
import { parsePrescriptionInput } from "../utils/prescription-input.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const notFound = () => new HttpError(404, "ไม่พบข้อมูล");

/** :id ต้องเป็นผู้ป่วยของแพทย์ที่ login อยู่ · patient id อยู่ที่ res.locals.patientId */
export const requireOwnPatient: RequestHandler = async (req, res, next) => {
  const { id } = req.params;
  if (typeof id !== "string" || !UUID.test(id) || !(await isDoctorsPatient(res.locals.doctorId, id))) {
    throw notFound();
  }
  res.locals.patientId = id;
  next();
};

export const getPatients: RequestHandler = async (_req, res) => {
  res.json(await listDoctorPatients(res.locals.doctorId));
};

/**
 * GET /doctor/patients/export · ข้อมูลผู้ป่วยทุกคน: ข้อมูลส่วนตัว ค่าน้ำตาล เกณฑ์ แผนการตรวจ คำสั่งยา
 * ไม่มี OTP / แชท / ข้อมูลระบบ (ดู model/export.ts) · หน้าเว็บสร้างเป็นไฟล์ CSV เอง
 */
export const getPatientsExport: RequestHandler = async (_req, res) => {
  res.json(await exportDoctorPatients(res.locals.doctorId));
};

/** POST /doctor/patients { hn, phone } · กติกาเดียวกับหน้า login ของผู้ป่วย (controller/auth.ts) */
function parseHnPhone(body: unknown) {
  const { hn, phone } = (body ?? {}) as Record<string, unknown>;
  if (typeof hn !== "string" || !hn.trim() || hn.trim().length > 50) throw new HttpError(400, "HN ไม่ถูกต้อง");
  if (typeof phone !== "string" || !/^0\d{9}$/.test(phone)) {
    throw new HttpError(400, "เบอร์มือถือต้องเป็น 10 หลัก ขึ้นต้นด้วย 0");
  }
  return { hn: hn.trim(), phone };
}

export const postPatient: RequestHandler = async (req, res) => {
  const { hn, phone } = parseHnPhone(req.body);
  const id = await createPatient(res.locals.doctorId, hn, phone);
  res.status(201).json({ id });
};

const alreadyRegistered = () => new HttpError(409, "ผู้ป่วยลงทะเบียนแล้ว แก้ไขหรือลบจากหน้านี้ไม่ได้");

/** แก้ HN / เบอร์ที่กรอกผิด ก่อนผู้ป่วยลงทะเบียน */
export const putPatient: RequestHandler = async (req, res) => {
  const { hn, phone } = parseHnPhone(req.body);
  if (!(await updatePendingPatient(res.locals.doctorId, res.locals.patientId, hn, phone))) throw alreadyRegistered();
  res.status(204).end();
};

/** ลบผู้ป่วยที่เพิ่มผิด ก่อนผู้ป่วยลงทะเบียน */
export const deletePatient: RequestHandler = async (_req, res) => {
  if (!(await deletePendingPatient(res.locals.doctorId, res.locals.patientId))) throw alreadyRegistered();
  res.status(204).end();
};

/** PUT /doctor/patients/:id/disabled { disabled: boolean } · ปิด / เปิดใช้งานผู้ป่วย */
export const putPatientDisabled: RequestHandler = async (req, res) => {
  const { disabled } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof disabled !== "boolean") throw new HttpError(400, "disabled ต้องเป็น true หรือ false");
  await setPatientDisabled(res.locals.doctorId, res.locals.patientId, disabled);
  res.status(204).end();
};

/** ทุกอย่างของผู้ป่วย 1 คนที่หน้า dashboard ใช้ ในคำขอเดียว */
export const getPatient: RequestHandler = async (_req, res) => {
  const id: string = res.locals.patientId;
  const [profile, disabled, plans, thresholds, readings, prescriptions, chat] = await Promise.all([
    getProfile(id),
    isPatientDisabled(id),
    getTestPlans(id),
    getThresholds(id),
    listReadings(id),
    listPrescriptions(id),
    listMessages(id),
  ]);
  if (!profile) throw notFound();
  res.json({ profile, disabled: disabled === true, plans, thresholds, readings, prescriptions, messages: chat.messages });
};

export const postDoctorMessage: RequestHandler = async (req, res) => {
  const patientId: string = res.locals.patientId;
  const { photos, ...input } = await parseMessageForm(req);
  const keys = await Promise.all(photos.map((jpeg) => chatPhotos.put(patientId, jpeg)));
  try {
    const id = await createDoctorMessage(res.locals.doctorId, patientId, input, keys);
    res.status(201).json({ id });
  } catch (err) {
    await Promise.all(keys.map((key) => chatPhotos.delete(key)));
    throw err;
  }
};

export const putPatientMessagesRead: RequestHandler = async (_req, res) => {
  await markPatientMessagesRead(res.locals.patientId);
  res.status(204).end();
};

export const getPatientAttachment: RequestHandler = async (req, res) => {
  const { attachmentId } = req.params;
  const key =
    typeof attachmentId === "string" && UUID.test(attachmentId)
      ? await getAttachmentKey(res.locals.patientId, attachmentId)
      : undefined;
  if (!key) throw notFound();
  const jpeg = await chatPhotos.get(key);
  res.set("X-Content-Type-Options", "nosniff").set("Cache-Control", "private, max-age=86400").type("image/jpeg").send(jpeg);
};

/** รูปอาหารที่ผู้ป่วยแนบกับค่าน้ำตาล (เหมือน GET /readings/:id/photo ฝั่งผู้ป่วย) */
export const getPatientReadingPhoto: RequestHandler = async (req, res) => {
  const { readingId } = req.params;
  const key =
    typeof readingId === "string" && UUID.test(readingId)
      ? await getPhotoKey(res.locals.patientId, readingId)
      : undefined;
  if (!key) throw notFound();
  const jpeg = await foodPhotos.get(key);
  res.set("X-Content-Type-Options", "nosniff").set("Cache-Control", "private, max-age=86400").type("image/jpeg").send(jpeg);
};

export const postPrescription: RequestHandler = async (req, res) => {
  const rx = parsePrescriptionInput(req.body);
  const id = await createPrescription(res.locals.doctorId, res.locals.patientId, rx, bangkokDate());
  res.status(201).json({ id });
};

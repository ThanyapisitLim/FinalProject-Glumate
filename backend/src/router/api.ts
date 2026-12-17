import { raw, Router } from "express";
import { logout, requestOtp, verifyOtp } from "../controller/auth.js";
import {
  deletePatientLine,
  doctorGoogleCallback,
  doctorLogout,
  getDoctorMe,
  getLinkRequests,
  startDoctorGoogleLogin,
} from "../controller/doctor.js";
import {
  getPatient,
  getPatientAttachment,
  getPatientReadingPhoto,
  deletePatient,
  getPatients,
  getPatientsExport,
  postDoctorMessage,
  postPatient,
  postPrescription,
  putPatient,
  putPatientDisabled,
  putPatientMessagesRead,
  requireOwnPatient,
} from "../controller/doctor-patients.js";
import { getLinkStatus, lineCallback, requestLink, startLineLogin, verifyLink } from "../controller/line.js";
import { deletePhoto, getLogbook, getPhoto, putPhoto, putReading, removeReading } from "../controller/logbook.js";
import { getMe, getMeLine, putMe } from "../controller/me.js";
import { getAttachment, getMessages, postMessage, putRead } from "../controller/messages.js";
import { getPrescriptions } from "../controller/prescriptions.js";
import { getSupportStatus, postSupport } from "../controller/support.js";
import { requireDoctor } from "../middleware/require-doctor.js";
import { requirePatient } from "../middleware/require-patient.js";

export const api = Router();

// ข้อมูลสุขภาพ ห้าม browser หรือ proxy เก็บ cache
api.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

api.post("/auth/request-otp", requestOtp);
api.post("/auth/verify-otp", verifyOtp);
api.post("/auth/logout", logout);

// ผูก LINE ครั้งแรกที่คลินิก (ดู controller/line.ts)
api.get("/line/login", startLineLogin);
api.get("/line/callback", lineCallback);
api.get("/link", getLinkStatus);
api.post("/link/request", requestLink);
api.post("/link/verify", verifyLink);

api.get("/me", requirePatient, getMe);
api.put("/me", requirePatient, putMe);
api.get("/me/line", requirePatient, getMeLine);

// อ่านอย่างเดียว: การสั่งยาจะมาจาก dashboard แพทย์ ซึ่งต้องมี login แพทย์ก่อน
api.get("/prescriptions", requirePatient, getPrescriptions);

api.get("/logbook", requirePatient, getLogbook);
api.put("/readings", requirePatient, putReading);
api.delete("/readings/:id", requirePatient, removeReading);
api.get("/readings/:id/photo", requirePatient, getPhoto);
api.put("/readings/:id/photo", requirePatient, raw({ type: "image/jpeg", limit: "2mb" }), putPhoto);
api.delete("/readings/:id/photo", requirePatient, deletePhoto);

// แชทกับแพทย์ · รูปแนบไม่เกิน 4 รูป รูปละไม่เกิน 2 MB
api.get("/messages", requirePatient, getMessages);
api.post("/messages", requirePatient, raw({ type: "multipart/form-data", limit: "9mb" }), postMessage);
api.put("/messages/read", requirePatient, putRead);
api.get("/messages/attachments/:id", requirePatient, getAttachment);

// รายงานปัญหา / ขอลบบัญชี จากหน้าตั้งค่า
api.get("/support", requirePatient, getSupportStatus);
api.post("/support", requirePatient, postSupport);

// Dashboard แพทย์
api.get("/doctor/google/login", startDoctorGoogleLogin);
api.get("/doctor/google/callback", doctorGoogleCallback);
api.post("/doctor/logout", doctorLogout);
api.get("/doctor/me", requireDoctor, getDoctorMe);
// ผู้ป่วยในความดูแล (ดู controller/doctor-patients.ts)
api.get("/doctor/patients", requireDoctor, getPatients);
api.post("/doctor/patients", requireDoctor, postPatient);
// ต้องอยู่ก่อน /doctor/patients/:id
api.get("/doctor/patients/export", requireDoctor, getPatientsExport);
api.get("/doctor/patients/:id", requireDoctor, requireOwnPatient, getPatient);
// แก้ / ลบผู้ป่วยที่เพิ่มผิด ได้เฉพาะก่อนผู้ป่วยลงทะเบียน
api.put("/doctor/patients/:id", requireDoctor, requireOwnPatient, putPatient);
api.delete("/doctor/patients/:id", requireDoctor, requireOwnPatient, deletePatient);
// ปิด / เปิดใช้งานผู้ป่วย (patients.disabled)
api.put("/doctor/patients/:id/disabled", requireDoctor, requireOwnPatient, putPatientDisabled);
api.post(
  "/doctor/patients/:id/messages",
  requireDoctor,
  requireOwnPatient,
  raw({ type: "multipart/form-data", limit: "9mb" }),
  postDoctorMessage,
);
api.put("/doctor/patients/:id/messages/read", requireDoctor, requireOwnPatient, putPatientMessagesRead);
api.get("/doctor/patients/:id/attachments/:attachmentId", requireDoctor, requireOwnPatient, getPatientAttachment);
api.get("/doctor/patients/:id/readings/:readingId/photo", requireDoctor, requireOwnPatient, getPatientReadingPhoto);
api.post("/doctor/patients/:id/prescriptions", requireDoctor, requireOwnPatient, postPrescription);
api.get("/doctor/link-requests", requireDoctor, getLinkRequests);
api.delete("/doctor/patients/:id/line", requireDoctor, deletePatientLine);

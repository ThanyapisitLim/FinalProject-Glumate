import { raw, Router } from "express";
import { logout, requestOtp, verifyOtp } from "../controller/auth.js";
import { deletePhoto, getLogbook, getPhoto, putPhoto, putReading, removeReading } from "../controller/logbook.js";
import { getMe, putMe } from "../controller/me.js";
import { getAttachment, getMessages, postMessage, putRead } from "../controller/messages.js";
import { getPrescriptions } from "../controller/prescriptions.js";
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

api.get("/me", requirePatient, getMe);
api.put("/me", requirePatient, putMe);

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

import { Router } from "express";
import { logout, requestOtp, verifyOtp } from "../controller/auth.js";
import { getMe, putMe } from "../controller/me.js";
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

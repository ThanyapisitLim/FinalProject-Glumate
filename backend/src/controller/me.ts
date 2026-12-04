import type { RequestHandler } from "express";
import { getLineLink, getProfile, saveProfile } from "../model/patient.js";
import { HttpError } from "../utils/http-error.js";
import { getLineProfile } from "../utils/line.js";
import { parseProfileInput } from "../utils/profile-input.js";

export const getMe: RequestHandler = async (_req, res) => {
  const profile = await getProfile(res.locals.patientId);
  if (!profile) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.json(profile);
};

export const putMe: RequestHandler = async (req, res) => {
  const profile = await saveProfile(res.locals.patientId, parseProfileInput(req.body));
  if (!profile) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.json(profile);
};

/** หน้าตั้งค่าแสดงบัญชี LINE ที่เชื่อมไว้ · LINE user id ไม่ถูกส่งออกไป */
export const getMeLine: RequestHandler = async (_req, res) => {
  const link = await getLineLink(res.locals.patientId);
  if (!link) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  if (!link.lineUserId) return res.json({ linked: false, linkedAt: null, name: null, picture: null });
  const profile = await getLineProfile(link.lineUserId).catch(() => null);
  res.json({ linked: true, linkedAt: link.lineLinkedAt, name: profile?.name || null, picture: profile?.picture ?? null });
};

import type { RequestHandler } from "express";
import { getProfile, saveProfile } from "../model/patient.js";
import { HttpError } from "../utils/http-error.js";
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

import type { Request, RequestHandler } from "express";
import { getProfile } from "../model/patient.js";
import { deleteReading, getPhotoKey, listReadings, saveReading, setPhotoKey } from "../model/reading.js";
import { getTestPlans, getThresholds } from "../model/test-plan.js";
import { HttpError } from "../utils/http-error.js";
import { deleteFoodPhoto, getFoodPhoto, putFoodPhoto } from "../utils/photo-storage.js";
import { parseReadingInput } from "../utils/reading-input.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const notFound = () => new HttpError(404, "ไม่พบข้อมูล");

function readingId(req: Request) {
  const { id } = req.params;
  if (typeof id !== "string" || !UUID.test(id)) throw notFound();
  return id;
}

export const getLogbook: RequestHandler = async (_req, res) => {
  const id: string = res.locals.patientId;
  const [profile, plans, thresholds, readings] = await Promise.all([
    getProfile(id),
    getTestPlans(id),
    getThresholds(id),
    listReadings(id),
  ]);
  if (!profile) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  res.json({ registeredAt: profile.registeredAt, plans, thresholds, readings });
};

export const putReading: RequestHandler = async (req, res) => {
  res.json(await saveReading(res.locals.patientId, parseReadingInput(req.body)));
};

export const removeReading: RequestHandler = async (req, res) => {
  const key = await deleteReading(res.locals.patientId, readingId(req));
  if (key === undefined) throw notFound();
  if (key) await deleteFoodPhoto(key);
  res.status(204).end();
};

export const getPhoto: RequestHandler = async (req, res) => {
  const key = await getPhotoKey(res.locals.patientId, readingId(req));
  if (!key) throw notFound();
  const jpeg = await getFoodPhoto(key);
  res.set("X-Content-Type-Options", "nosniff").type("image/jpeg").send(jpeg);
};

export const putPhoto: RequestHandler = async (req, res) => {
  const patientId: string = res.locals.patientId;
  const id = readingId(req);
  const jpeg: unknown = req.body;
  // ดูเนื้อไฟล์จริง ไม่เชื่อ Content-Type ที่ browser บอก
  if (!Buffer.isBuffer(jpeg) || jpeg.length < 4 || jpeg.readUIntBE(0, 3) !== 0xffd8ff) {
    throw new HttpError(400, "รูปต้องเป็นไฟล์ JPEG");
  }
  if ((await getPhotoKey(patientId, id)) === undefined) throw notFound();
  const key = await putFoodPhoto(patientId, jpeg);
  let saved: Awaited<ReturnType<typeof setPhotoKey>>;
  try {
    saved = await setPhotoKey(patientId, id, key);
    if (!saved) throw notFound();
  } catch (err) {
    await deleteFoodPhoto(key);
    throw err;
  }
  if (saved.oldKey) await deleteFoodPhoto(saved.oldKey);
  res.json(saved.reading);
};

export const deletePhoto: RequestHandler = async (req, res) => {
  const saved = await setPhotoKey(res.locals.patientId, readingId(req), null);
  if (!saved) throw notFound();
  if (saved.oldKey) await deleteFoodPhoto(saved.oldKey);
  res.json(saved.reading);
};

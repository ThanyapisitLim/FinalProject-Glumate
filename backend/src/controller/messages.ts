import type { RequestHandler } from "express";
import {
  createPatientMessage,
  getAttachmentKey,
  listMessages,
  markDoctorMessagesRead,
} from "../model/message.js";
import { HttpError } from "../utils/http-error.js";
import { parseMessageForm } from "../utils/message-input.js";
import { chatPhotos } from "../utils/photo-storage.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const getMessages: RequestHandler = async (_req, res) => {
  res.json(await listMessages(res.locals.patientId));
};

export const postMessage: RequestHandler = async (req, res) => {
  const patientId: string = res.locals.patientId;
  const { photos, ...input } = await parseMessageForm(req);
  const keys = await Promise.all(photos.map((jpeg) => chatPhotos.put(patientId, jpeg)));
  try {
    res.status(201).json(await createPatientMessage(patientId, input, keys));
  } catch (err) {
    await Promise.all(keys.map((key) => chatPhotos.delete(key)));
    throw err;
  }
};

export const getAttachment: RequestHandler = async (req, res) => {
  const { id } = req.params;
  const key = typeof id === "string" && UUID.test(id) ? await getAttachmentKey(res.locals.patientId, id) : undefined;
  if (!key) throw new HttpError(404, "ไม่พบข้อมูล");
  const jpeg = await chatPhotos.get(key);
  res.set("X-Content-Type-Options", "nosniff").type("image/jpeg").send(jpeg);
};

export const putRead: RequestHandler = async (_req, res) => {
  await markDoctorMessagesRead(res.locals.patientId);
  res.status(204).end();
};

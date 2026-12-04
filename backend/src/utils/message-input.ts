import type { Request } from "express";
import type { MessageInput } from "../model/message.js";
import { HttpError } from "./http-error.js";
import { isJpeg } from "./photo-storage.js";

// ค่าเดียวกับ frontend/src/app/(task)/chat/new/new-message-form.tsx
export const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const SUBJECT_MAX = 255; // varchar(255)
const BODY_MAX = 2000;

function text(v: FormDataEntryValue | null, label: string, max: number) {
  if (v === null) return null;
  if (typeof v !== "string") throw new HttpError(400, `${label}ไม่ถูกต้อง`);
  // form-data ส่งบรรทัดใหม่มาเป็น \r\n
  const s = v.replace(/\r\n?/g, "\n").trim();
  if (s.length > max) throw new HttpError(400, `${label}ยาวเกินไป`);
  return s || null;
}

/** multipart/form-data: subject, body และ photo (JPEG) ได้ไม่เกิน 4 ไฟล์ · body มาจาก express.raw */
export async function parseMessageForm(req: Request): Promise<MessageInput & { photos: Buffer[] }> {
  const type = req.get("content-type") ?? "";
  if (!Buffer.isBuffer(req.body) || !type.startsWith("multipart/form-data")) {
    throw new HttpError(400, "คำขอไม่ถูกต้อง");
  }
  let form: FormData;
  try {
    form = await new Response(new Uint8Array(req.body), { headers: { "content-type": type } }).formData();
  } catch {
    throw new HttpError(400, "คำขอไม่ถูกต้อง");
  }

  const subject = text(form.get("subject"), "หัวเรื่อง", SUBJECT_MAX);
  const body = text(form.get("body"), "ข้อความ", BODY_MAX);
  if (!subject && !body) throw new HttpError(400, "กรุณาพิมพ์หัวเรื่องหรือข้อความ");

  const files = form.getAll("photo");
  if (files.length > MAX_PHOTOS) throw new HttpError(400, "แนบรูปได้ไม่เกิน 4 รูป");
  const photos: Buffer[] = [];
  for (const f of files) {
    if (typeof f === "string") throw new HttpError(400, "รูปต้องเป็นไฟล์ JPEG");
    if (f.size > MAX_PHOTO_BYTES) throw new HttpError(400, "รูปใหญ่เกินไป");
    const jpeg = Buffer.from(await f.arrayBuffer());
    if (!isJpeg(jpeg)) throw new HttpError(400, "รูปต้องเป็นไฟล์ JPEG");
    photos.push(jpeg);
  }
  return { subject, body, photos };
}

import type { RequestHandler } from "express";
import { createSupportRequest, pendingDeleteRequest, type SupportInput } from "../model/support.js";
import { HttpError } from "../utils/http-error.js";

const CATEGORIES = ["bug", "wrong_data", "login", "suggestion", "other"];
const MESSAGE_MAX = 2000;
const INFO_KEYS = ["appVersion", "userAgent", "language", "screen", "page"];
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
/** ส่งได้ไม่เกิน 5 เรื่องต่อชั่วโมงต่อผู้ป่วย (หน่วยความจำ) */
const recent = new Map<string, number[]>();

function parse(body: unknown): SupportInput {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.kind !== "problem" && b.kind !== "delete_account") throw new HttpError(400, "คำขอไม่ถูกต้อง");
  const message = typeof b.message === "string" ? b.message.replace(/\r\n?/g, "\n").trim() : "";
  if (message.length > MESSAGE_MAX) throw new HttpError(400, "ข้อความยาวเกินไป");
  let category: string | null = null;
  if (b.kind === "problem") {
    if (typeof b.category !== "string" || !CATEGORIES.includes(b.category)) throw new HttpError(400, "กรุณาเลือกประเภทปัญหา");
    if (!message) throw new HttpError(400, "กรุณาเล่าปัญหาที่พบ");
    category = b.category;
  }
  // เก็บเฉพาะข้อมูลอุปกรณ์ที่รู้จัก แต่ละค่าไม่เกิน 300 ตัวอักษร
  const raw = (typeof b.appInfo === "object" && b.appInfo) || {};
  const appInfo: Record<string, string> = {};
  for (const k of INFO_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v) appInfo[k] = v.slice(0, 300);
  }
  return { kind: b.kind, category, message: message || null, appInfo };
}

export const postSupport: RequestHandler = async (req, res) => {
  const patientId: string = res.locals.patientId;
  const input = parse(req.body);
  const now = Date.now();
  const times = (recent.get(patientId) ?? []).filter((t) => t > now - WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) throw new HttpError(429, "ส่งเรื่องบ่อยเกินไป กรุณาลองใหม่ภายหลัง");
  recent.set(patientId, [...times, now]);
  res.status(201).json(await createSupportRequest(patientId, input));
};

export const getSupportStatus: RequestHandler = async (_req, res) => {
  res.json({ deleteRequestedAt: await pendingDeleteRequest(res.locals.patientId) });
};

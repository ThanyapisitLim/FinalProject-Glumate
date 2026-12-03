import type { ErrorRequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  // body-parser: JSON ผิดรูปแบบหรือใหญ่เกินไป
  if (err?.status >= 400 && err?.status < 500) {
    res.status(err.status).json({ message: "คำขอไม่ถูกต้อง" });
    return;
  }
  // log แค่ message เพราะ error ของ pg มี detail ที่อาจมีข้อมูลผู้ป่วย
  console.error("unhandled error:", err?.message ?? err);
  res.status(500).json({ message: "ระบบขัดข้อง กรุณาลองใหม่" });
};

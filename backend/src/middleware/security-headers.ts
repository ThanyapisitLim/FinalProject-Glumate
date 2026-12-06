import type { RequestHandler } from "express";

const production = process.env.NODE_ENV === "production";

/**
 * Header ความปลอดภัยของทุกคำตอบจาก backend (OWASP A05)
 * ปกติ browser เรียก API ผ่าน rewrite ของ Next.js ซึ่งใส่ header ของหน้าเว็บให้อยู่แล้ว (frontend/next.config.ts)
 * ชุดนี้กันกรณีเปิด backend ตรง ๆ · API ตอบเป็น JSON (มีหน้า HTML เดียวคือ callback ของ Google ที่ไม่มี script)
 * จึงปิดทุกอย่างใน CSP ได้
 */
export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.set({
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  // บังคับ HTTPS 2 ปี · ไม่ส่งตอน dev เพราะ browser จะจำไว้กับ localhost
  if (production) res.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  next();
};

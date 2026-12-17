import type { NextConfig } from "next";
import { version } from "./package.json";

// อ่านตอน build (ไม่ใช่ตอนรัน) ถ้าเปลี่ยนที่อยู่ backend ต้อง build ใหม่
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";
const production = process.env.NODE_ENV === "production";

/**
 * Content Security Policy (OWASP A03/A05): โหลดได้เฉพาะจากโดเมนเราเอง ยกเว้นรูปโปรไฟล์ LINE
 * - script/style ต้องมี 'unsafe-inline' เพราะ Next.js ใส่ script inline ตอน render และหน้าเป็น static
 *   (cacheComponents) ใช้ nonce ไม่ได้ ถ้าใช้ nonce ทุกหน้าจะต้อง render ใหม่ทุกคำขอ
 * - ตอน dev Turbopack ใช้ eval และ websocket สำหรับ hot reload
 * - frame-ancestors 'none' กันหน้าเว็บถูกฝังใน iframe เพื่อหลอกให้กด (clickjacking)
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  // data:/blob: = รูปที่เพิ่งถ่ายก่อนอัปโหลด · line-scdn = รูปโปรไฟล์ LINE
  "img-src 'self' data: blob: https://profile.line-scdn.net https://sprofile.line-scdn.net https://obs.line-scdn.net",
  "font-src 'self'",
  `connect-src 'self'${production ? "" : " ws: wss:"}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(production ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // บังคับ HTTPS 2 ปี รวม subdomain · ไม่ส่งตอน dev เพราะ browser จะจำไว้กับ localhost
  ...(production ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // ไม่ส่ง path (เช่น /doctor/patients/<id>) ไปให้เว็บอื่น
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // ถ่ายรูปใช้ <input capture> ซึ่งเปิดแอปกล้องของเครื่อง ไม่ต้องใช้สิทธิ์ camera ของหน้าเว็บ
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // แสดงในหน้าตั้งค่า และแนบไปกับรายงานปัญหา
  env: { NEXT_PUBLIC_APP_VERSION: version },
  // ไม่บอกว่าใช้ Next.js
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // เมนู "ตั้งค่า" ของผู้ป่วยแต่ละคนเปิดที่หน้าย่อยแรก (ข้อมูลผู้ป่วย)
  async redirects() {
    return [
      {
        source: "/doctor/patients/:id/settings",
        destination: "/doctor/patients/:id/settings/info",
        permanent: false,
      },
    ];
  },
  // ให้ browser เห็น API เป็นโดเมนเดียวกับเว็บ cookie ของ session จึงใช้ SameSite=Strict ได้
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
  // standalone = bundle เฉพาะไฟล์ที่ต้องใช้ ไว้ทำ Docker image ขนาดเล็ก (Vercel ไม่สนค่านี้)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

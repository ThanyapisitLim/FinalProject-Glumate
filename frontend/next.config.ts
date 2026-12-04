import type { NextConfig } from "next";
import { version } from "./package.json";

// อ่านตอน build (ไม่ใช่ตอนรัน) ถ้าเปลี่ยนที่อยู่ backend ต้อง build ใหม่
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // แสดงในหน้าตั้งค่า และแนบไปกับรายงานปัญหา
  env: { NEXT_PUBLIC_APP_VERSION: version },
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

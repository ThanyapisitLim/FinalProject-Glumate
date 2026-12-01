import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

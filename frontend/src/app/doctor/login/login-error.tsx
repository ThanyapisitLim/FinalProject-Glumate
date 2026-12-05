"use client";

import { useSearchParams } from "next/navigation";

/** Why Google sign-in sent the doctor back here (backend controller/doctor.ts). */
const MESSAGES: Record<string, string> = {
  not_allowed: "บัญชี Google นี้ยังไม่ได้รับสิทธิ์เข้าใช้ ติดต่อผู้ดูแลระบบเพื่อเพิ่มอีเมลของคุณ",
  cancelled: "ยกเลิกการเข้าสู่ระบบแล้ว",
  expired: "หมดเวลา กรุณากดเข้าสู่ระบบอีกครั้ง",
  failed: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่",
  unavailable: "ยังไม่ได้ตั้งค่า Google Sign-In ที่ระบบ",
};

export function LoginError() {
  const code = useSearchParams().get("error");
  const message = code ? (MESSAGES[code] ?? MESSAGES.failed) : "";
  return (
    <p
      role="alert"
      className={message ? "mt-6 rounded-[14px] bg-missed-bg px-4 py-3 text-[15px] font-semibold text-missed" : "sr-only"}
    >
      {message}
    </p>
  );
}

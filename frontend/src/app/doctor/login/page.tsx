import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { LoginError } from "./login-error";

export const metadata: Metadata = { title: "เข้าสู่ระบบแพทย์", robots: { index: false } };

/** Google Sign-In: only Google accounts whose email is set on a doctor in the database get in. */
export default function DoctorLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#FBF6F8] p-4">
      <div className="w-full max-w-[600px] rounded-[32px] bg-surface px-6 py-12 text-center shadow-[0_16px_48px_rgba(120,40,80,0.08)] sm:px-12">
        <div className="flex justify-center">
          <Logo size={100} />
        </div>
        <h1 className="mt-8 text-[34px] font-bold text-ink">Glumate</h1>
        <p className="mt-2 text-[18px] text-muted">สำหรับแพทย์</p>
        <Suspense fallback={null}>
          <LoginError />
        </Suspense>
        {/* A full page load, not a client-side link: the backend redirects on to Google. */}
        <a
          href="/api/doctor/google/login"
          className="mt-8 flex h-[68px] items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-line text-[19px] font-bold text-ink transition hover:border-primary hover:bg-tint-1 focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none"
        >
          <GoogleMark />
          เข้าสู่ระบบด้วย Google
        </a>
        <p className="mt-8 text-[15px] text-muted">ใช้ได้เฉพาะบัญชีที่ได้รับสิทธิ์จากผู้ดูแลระบบ</p>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

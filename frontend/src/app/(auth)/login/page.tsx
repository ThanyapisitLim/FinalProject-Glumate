import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { Logo } from "@/components/logo";
import { T } from "@/components/t";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage() {
  return (
    <AuthShell>
      {/* Phone header — on iPad the same content lives in the brand panel */}
      <header className="bg-tint-3 px-6 pt-14 pb-10 md:hidden">
        <Logo size={64} />
        <h1 className="mt-6 text-[30px] leading-[1.3] font-bold text-ink">
          <T>ดูแลน้ำตาล</T>
          <br />
          <T>ระหว่างตั้งครรภ์</T>
        </h1>
      </header>
      <LoginForm />
    </AuthShell>
  );
}

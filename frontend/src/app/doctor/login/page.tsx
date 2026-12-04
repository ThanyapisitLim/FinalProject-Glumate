import type { Metadata } from "next";
import { DoctorLoginForm } from "./doctor-login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบแพทย์", robots: { index: false } };

export default function DoctorLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-tint-3 p-4 md:p-10">
      <DoctorLoginForm />
    </main>
  );
}

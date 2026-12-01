import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "ข้อมูลผู้ป่วย" };

export default function RegisterPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}

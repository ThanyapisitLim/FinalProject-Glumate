import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { OtpForm } from "./otp-form";

export const metadata: Metadata = { title: "กรอกรหัส OTP" };

export default function OtpPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <OtpForm />
      </Suspense>
    </AuthShell>
  );
}

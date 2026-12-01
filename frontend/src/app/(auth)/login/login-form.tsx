"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Label, TextInput, primaryButtonClass } from "@/components/ui";
import { formatPhone, onlyDigits } from "@/lib/format";
import { makeOtpRef, setPendingLogin } from "@/lib/storage";

export function LoginForm() {
  const router = useRouter();
  const [hn, setHn] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const phoneDigits = onlyDigits(phone);
  const valid = hn.trim().length > 0 && /^0\d{9}$/.test(phoneDigits);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    // TODO: POST HN + phone to the backend to send an OTP SMS; it should return the ref code.
    setPendingLogin({ hn: hn.trim(), phone: phoneDigits, ref: makeOtpRef(), sentAt: Date.now() });
    router.push("/otp");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col px-6 pt-8 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-12 md:pt-14 md:pb-12">
      <div className="mb-8 hidden md:block">
        <h1 className="text-[28px] font-bold text-ink">เข้าสู่ระบบ</h1>
        <p className="mt-1 text-[15px] text-muted">ใช้ HN และเบอร์โทรที่ให้ไว้กับคลินิก</p>
      </div>
      <div className="space-y-6">
        <div>
          <Label htmlFor="hn">HN (รหัสผู้ป่วย)</Label>
          <TextInput
            id="hn"
            name="hn"
            inputMode="numeric"
            autoComplete="username"
            placeholder="เช่น 6701234"
            value={hn}
            onChange={(e) => setHn(e.target.value)}
            className="h-[52px] text-[17px]"
          />
        </div>
        <div>
          <Label htmlFor="phone">เบอร์โทรศัพท์</Label>
          <TextInput
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="0XX-XXX-XXXX"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            className="h-[52px] text-[17px]"
          />
        </div>
      </div>

      <div className="mt-auto pt-12 md:pt-10">
        <button type="submit" disabled={!valid || submitting} className={primaryButtonClass}>
          ขอรหัส OTP
        </button>
        <p className="mt-5 text-center text-[14px] text-muted">
          เข้าใช้งานไม่ได้? ติดต่อคลินิกฝากครรภ์
        </p>
      </div>
    </form>
  );
}

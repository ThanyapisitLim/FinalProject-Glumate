"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/t";
import { FormError, Label, TextInput, primaryButtonClass } from "@/components/ui";
import { errorMessage, requestOtp } from "@/lib/api";
import { formatPhone, onlyDigits } from "@/lib/format";
import { setPendingLogin } from "@/lib/storage";

export function LoginForm() {
  const t = useT();
  const router = useRouter();
  const [hn, setHn] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const phoneDigits = onlyDigits(phone);
  const valid = hn.trim().length > 0 && /^0\d{9}$/.test(phoneDigits);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const otp = await requestOtp(hn.trim(), phoneDigits);
      setPendingLogin({ hn: hn.trim(), phone: phoneDigits, ...otp, sentAt: Date.now() });
      router.push("/otp");
    } catch (err) {
      setError(errorMessage(err));
    }
    // This screen stays mounted between visits, so always re-enable the button.
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col px-6 pt-8 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-12 md:pt-14 md:pb-12">
      <div className="mb-8 hidden md:block">
        <h1 className="text-[28px] font-bold text-ink">{t("เข้าสู่ระบบ")}</h1>
        <p className="mt-1 text-[15px] text-muted">{t("ใช้ HN และเบอร์โทรที่ให้ไว้กับคลินิก")}</p>
      </div>
      <div className="space-y-6">
        <div>
          <Label htmlFor="hn">{t("HN (รหัสผู้ป่วย)")}</Label>
          <TextInput
            id="hn"
            name="hn"
            inputMode="numeric"
            autoComplete="username"
            placeholder={t("เช่น 6701234")}
            value={hn}
            onChange={(e) => setHn(e.target.value)}
            className="h-[52px] text-[17px]"
          />
        </div>
        <div>
          <Label htmlFor="phone">{t("เบอร์โทรศัพท์")}</Label>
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
        <FormError message={error} />
        <button type="submit" disabled={!valid || submitting} className={primaryButtonClass}>
          {t("ขอรหัส OTP")}
        </button>
        <p className="mt-5 text-center text-[14px] text-muted">
          {t("เข้าใช้งานไม่ได้? ติดต่อคลินิกฝากครรภ์")}
        </p>
      </div>
    </form>
  );
}

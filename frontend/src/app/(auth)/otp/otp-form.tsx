"use client";

import Link from "next/link";
import { redirect } from "next/navigation";
import { use, useRef, useState } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon } from "@/components/icons";
import { OTP_LENGTH, OtpInput } from "@/components/otp-input";
import { FormError, primaryButtonClass } from "@/components/ui";
import { errorMessage, requestOtp, verifyOtp } from "@/lib/api";
import { cx, maskPhone } from "@/lib/format";
import { clearPendingLogin, setPendingLogin } from "@/lib/storage";
import { useNow } from "@/lib/use-now";
import { usePendingLogin } from "@/lib/use-storage";
import { t } from "@/lib/i18n";

const RESEND_AFTER_SECONDS = 60;

export function OtpForm() {
  use(browser("The pending login is kept in sessionStorage."));

  const inputRef = useRef<HTMLInputElement>(null);
  const pending = usePendingLogin();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // The code boxes shake once on a wrong code.
  const [shaking, setShaking] = useState(false);
  const now = useNow(1000);

  if (!pending) {
    if (submitting) return null; // verified; the browser is loading the next page
    redirect("/login");
  }

  // `now` ticks on whole seconds, so clamp to avoid showing 1:01 right after sending.
  const secondsLeft = Math.min(
    RESEND_AFTER_SECONDS,
    Math.max(0, Math.ceil((pending.sentAt + RESEND_AFTER_SECONDS * 1000 - now) / 1000)),
  );

  async function resend() {
    if (!pending || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await requestOtp(pending.hn, pending.phone);
      if (res.next === "line") {
        // The clinic unlinked LINE meanwhile: start the first-time link.
        window.location.replace("/login");
        return;
      }
      setPendingLogin({ ...pending, challengeId: res.challengeId, ref: res.ref, channel: res.channel, sentAt: Date.now() });
      setCode("");
    } catch (err) {
      setError(errorMessage(err));
    }
    setSubmitting(false);
    inputRef.current?.focus();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (code.length !== OTP_LENGTH || !pending || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const me = await verifyOtp(pending.challengeId, code);
      clearPendingLogin();
      // Full page load on purpose: screens stay mounted across client navigations, and a form
      // still holding the previous patient's data could be saved to this one.
      window.location.replace(me.registeredAt ? "/home" : "/register");
    } catch (err) {
      setError(errorMessage(err));
      setShaking(true);
      setCode("");
      setSubmitting(false);
      inputRef.current?.focus();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col px-6 pt-4 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-12 md:pt-10 md:pb-12"
    >
      <Link
        href="/login"
        aria-label={t("ย้อนกลับ")}
        className="-ml-3 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
      >
        <ChevronLeftIcon size={26} strokeWidth={2.2} />
      </Link>

      <h1 className="mt-8 text-[30px] font-bold text-ink md:mt-6 md:text-[28px]">{t("กรอกรหัส OTP")}</h1>
      {pending.channel === "line" ? (
        <p className="mt-2 text-[16px] text-body">{t("ส่งรหัสไปที่ LINE ที่เชื่อมไว้แล้ว")}</p>
      ) : (
        <p className="mt-2 text-[16px] text-body">
          {t("ส่งไปที่")} <strong className="font-bold text-ink">{maskPhone(pending.phone)}</strong>
        </p>
      )}

      <div className={cx("mt-8", shaking && "animate-shake")} onAnimationEnd={() => setShaking(false)}>
        <OtpInput value={code} onChange={setCode} inputRef={inputRef} />
      </div>
      <p className="mt-3 text-[14px] text-muted">Ref: {pending.ref}</p>

      <div className="mt-8 flex h-[52px] items-center justify-between rounded-2xl bg-tint-1/60 px-4 text-[15px]">
        {secondsLeft > 0 ? (
          <>
            <span className="text-muted">{t("ส่งรหัสใหม่")}</span>
            <span className="text-muted tabular-nums" aria-live="polite">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={resend}
            className="-mx-4 h-full flex-1 rounded-2xl px-4 text-left font-semibold text-accent hover:text-accent-hover"
          >
            {t("ส่งรหัสใหม่")}
          </button>
        )}
      </div>

      {pending.channel === "line" ? (
        <p className="mt-4 text-[14px] text-muted">
          {t("ไม่ได้รับรหัส? ตรวจว่ายังเป็นเพื่อนกับ Glumate ใน LINE และไม่ได้บล็อกไว้")}
        </p>
      ) : null}

      <div className="mt-auto pt-12 md:pt-10">
        <FormError message={error} />
        <button
          type="submit"
          disabled={code.length !== OTP_LENGTH || submitting}
          className={primaryButtonClass}
        >
          {t("ยืนยัน")}
        </button>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon } from "@/components/icons";
import { primaryButtonClass } from "@/components/ui";
import { cx, maskPhone, onlyDigits } from "@/lib/format";
import {
  clearPendingLogin,
  getPatient,
  getPendingLogin,
  makeOtpRef,
  setPendingLogin,
  setSession,
} from "@/lib/storage";
import { useNow } from "@/lib/use-now";

const OTP_LENGTH = 6;
const RESEND_AFTER_SECONDS = 60;

export function OtpForm() {
  use(browser("The pending login is kept in sessionStorage."));

  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(getPendingLogin);
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);

  // autoFocus doesn't fire reliably when the boundary reveals after client navigation.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const now = useNow(1000);

  if (!pending) redirect("/login");

  // `now` ticks on whole seconds, so clamp to avoid showing 1:01 right after sending.
  const secondsLeft = Math.min(
    RESEND_AFTER_SECONDS,
    Math.max(0, Math.ceil((pending.sentAt + RESEND_AFTER_SECONDS * 1000 - now) / 1000)),
  );

  function resend() {
    // TODO: ask the backend to resend the OTP.
    const next = { ...pending!, ref: makeOtpRef(), sentAt: Date.now() };
    setPendingLogin(next);
    setPending(next);
    setCode("");
    inputRef.current?.focus();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (code.length !== OTP_LENGTH || !pending) return;
    setSubmitting(true);
    // TODO: verify the code with the backend. For now any 6 digits are accepted.
    setSession({ hn: pending.hn, phone: pending.phone });
    clearPendingLogin();
    const registered = getPatient()?.hn === pending.hn;
    router.replace(registered ? "/home" : "/register");
  }

  const activeIndex = Math.min(code.length, OTP_LENGTH - 1);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col px-6 pt-4 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-12 md:pt-10 md:pb-12"
    >
      <Link
        href="/login"
        aria-label="ย้อนกลับ"
        className="-ml-3 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
      >
        <ChevronLeftIcon size={26} strokeWidth={2.2} />
      </Link>

      <h1 className="mt-8 text-[30px] font-bold text-ink md:mt-6 md:text-[28px]">กรอกรหัส OTP</h1>
      <p className="mt-2 text-[16px] text-body">
        ส่งไปที่ <strong className="font-bold text-ink">{maskPhone(pending.phone)}</strong>
      </p>

      <div className="relative mt-8">
        <div className="grid grid-cols-6 gap-2.5" aria-hidden="true">
          {Array.from({ length: OTP_LENGTH }, (_, i) => {
            const digit = code[i];
            const isActive = focused && i === activeIndex && code.length < OTP_LENGTH;
            return (
              <div
                key={i}
                className={cx(
                  "flex h-[58px] items-center justify-center rounded-[14px] border-[1.5px] text-[26px] font-bold text-ink transition",
                  digit ? "border-accent bg-tint-1" : "border-line bg-surface",
                  isActive && "border-accent ring-[3px] ring-accent/15",
                )}
              >
                {digit}
              </div>
            );
          })}
        </div>
        <input
          ref={inputRef}
          value={code}
          onChange={(e) => setCode(onlyDigits(e.target.value).slice(0, OTP_LENGTH))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={OTP_LENGTH}
          autoFocus
          aria-label="รหัส OTP 6 หลัก"
          className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
        />
      </div>
      <p className="mt-3 text-[14px] text-muted">Ref: {pending.ref}</p>

      <div className="mt-8 flex h-[52px] items-center justify-between rounded-2xl bg-tint-1/60 px-4 text-[15px]">
        {secondsLeft > 0 ? (
          <>
            <span className="text-muted">ส่งรหัสใหม่</span>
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
            ส่งรหัสใหม่
          </button>
        )}
      </div>

      <div className="mt-auto pt-12 md:pt-10">
        <button
          type="submit"
          disabled={code.length !== OTP_LENGTH || submitting}
          className={primaryButtonClass}
        >
          ยืนยัน
        </button>
      </div>
    </form>
  );
}

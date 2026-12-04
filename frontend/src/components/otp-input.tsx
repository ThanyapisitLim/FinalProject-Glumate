"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { cx, onlyDigits } from "@/lib/format";
import { t } from "@/lib/i18n";

export const OTP_LENGTH = 6;

/** Six boxes over one hidden input, so paste and SMS / keyboard autofill work. */
export function OtpInput({
  value,
  onChange,
  inputRef,
}: {
  value: string;
  onChange: (code: string) => void;
  /** for focusing the input again, e.g. after a wrong code */
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [focused, setFocused] = useState(false);
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);

  // autoFocus doesn't fire reliably when the boundary reveals after client navigation.
  useEffect(() => {
    ref.current?.focus();
  }, [ref]);

  return (
    <div className="relative">
      <div className="grid grid-cols-6 gap-2.5" aria-hidden="true">
        {Array.from({ length: OTP_LENGTH }, (_, i) => {
          const digit = value[i];
          const isActive = focused && i === activeIndex && value.length < OTP_LENGTH;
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
        ref={ref}
        value={value}
        onChange={(e) => onChange(onlyDigits(e.target.value).slice(0, OTP_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        autoFocus
        aria-label={t("รหัส OTP 6 หลัก")}
        className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
      />
    </div>
  );
}

"use client";

/**
 * Linking LINE, done once at the clinic with the doctor. Usually reached from /login: an HN that
 * hasn't linked LINE goes to LINE and comes back here, and its HN + phone are sent automatically.
 * Then the patient enters the code shown on the doctor's dashboard. Afterwards login codes go to LINE.
 * Opened directly, it asks for HN + phone itself.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon } from "@/components/icons";
import { LineMark } from "@/components/line-mark";
import { OTP_LENGTH, OtpInput } from "@/components/otp-input";
import { FormError, Label, TextInput, primaryButtonClass } from "@/components/ui";
import { ApiError, errorMessage, getLinkStatus, requestLink, verifyLink } from "@/lib/api";
import { cx, formatPhone, onlyDigits } from "@/lib/format";
import { clearPendingLink, getPendingLink } from "@/lib/storage";
import { t } from "@/lib/i18n";

type LineAccount = { name: string; picture: string | null };
type Step =
  | { kind: "loading" }
  | { kind: "line"; available: boolean }
  | { kind: "patient"; line: LineAccount }
  | { kind: "code"; line: LineAccount; challengeId: string; ref: string };

const ERRORS: Record<string, string> = {
  cancelled: "ยกเลิกการเชื่อม LINE แล้ว กดปุ่มด้านล่างเพื่อลองใหม่",
  expired: "หมดเวลา กรุณากดเชื่อม LINE อีกครั้ง",
  failed: "เชื่อม LINE ไม่สำเร็จ กรุณาลองใหม่",
  unavailable: "ระบบยังไม่เปิดให้เชื่อม LINE กรุณาติดต่อคลินิก",
};


export function LinkForm() {
  use(browser("The LINE account waiting to be linked is in an HttpOnly cookie."));
  const params = useSearchParams();
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const [hn, setHn] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => t(ERRORS[params.get("error") ?? ""] ?? ""));
  // The code boxes shake once on a wrong code.
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    (async () => {
      const { available, line } = await getLinkStatus();
      if (!line) return setStep({ kind: "line", available });
      const pending = getPendingLink();
      if (!pending) return setStep({ kind: "patient", line });
      // Back from LINE after /login: ask for the doctor's code straight away.
      const { challengeId, ref } = await requestLink(pending.hn, pending.phone);
      setStep({ kind: "code", line, challengeId, ref });
    })().catch((err) => {
      setError(errorMessage(err));
      setStep({ kind: "line", available: true });
    });
  }, []);

  /** The LINE cookie lasts 30 minutes: start again when it's gone. */
  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401 && step.kind !== "code") {
      setStep({ kind: "line", available: true });
    }
    setError(errorMessage(err));
  }

  const phoneDigits = onlyDigits(phone);

  async function submitPatient(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step.kind !== "patient" || busy || !hn.trim() || !/^0\d{9}$/.test(phoneDigits)) return;
    setBusy(true);
    setError("");
    try {
      const { challengeId, ref } = await requestLink(hn.trim(), phoneDigits);
      setStep({ kind: "code", line: step.line, challengeId, ref });
    } catch (err) {
      handleError(err);
    }
    setBusy(false);
  }

  async function submitCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step.kind !== "code" || busy || code.length !== OTP_LENGTH) return;
    setBusy(true);
    setError("");
    try {
      const me = await verifyLink(step.challengeId, code);
      clearPendingLink();
      // Full page load: drops anything a previous patient left in memory.
      window.location.replace(me.registeredAt ? "/home" : "/register");
    } catch (err) {
      handleError(err);
      setShaking(true);
      setCode("");
      setBusy(false);
    }
  }

  const back = (
    <Link
      href="/login"
      aria-label={t("ย้อนกลับ")}
      className="-ml-3 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
    >
      <ChevronLeftIcon size={26} strokeWidth={2.2} />
    </Link>
  );
  const shell = "flex flex-1 flex-col px-6 pt-4 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-12 md:pt-10 md:pb-12";

  if (step.kind === "loading") return null;

  if (step.kind === "line") {
    return (
      <div className={shell}>
        {back}
        <h1 className="mt-8 text-[30px] font-bold text-ink md:mt-6 md:text-[28px]">{t("เชื่อม LINE ครั้งแรก")}</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-body">
          {t("ทำที่คลินิกต่อหน้าคุณหมอ หลังจากนี้รหัสเข้าสู่ระบบจะส่งไปที่ LINE ของคุณ")}
        </p>
        <ol className="mt-6 space-y-3 text-[15px] text-body">
          {[
            "กดเชื่อม LINE แล้วกดเพิ่มเพื่อน Glumate",
            "กรอก HN และเบอร์โทร",
            "กรอกรหัสที่คุณหมอบอก",
          ].map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint-3 text-[14px] font-bold text-accent">
                {i + 1}
              </span>
              <span className="pt-0.5">{t(s)}</span>
            </li>
          ))}
        </ol>
        <div className="mt-auto pt-12 md:pt-10">
          <FormError message={error} />
          {step.available ? (
            // A full page load: LINE sends the browser back to /api/line/callback.
            <a href="/api/line/login" className={primaryButtonClass}>
              <LineMark />
              {t("เชื่อม LINE")}
            </a>
          ) : (
            <p className="text-center text-[15px] text-muted">{t(ERRORS.unavailable)}</p>
          )}
        </div>
      </div>
    );
  }

  const lineChip = (
    <div className="mt-6 flex items-center gap-3 rounded-2xl bg-tint-1 px-4 py-3">
      {step.line.picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- LINE profile picture
        <img src={step.line.picture} alt="" className="size-10 rounded-full object-cover" />
      ) : (
        <span className="size-10 rounded-full bg-[#06C755]" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{t("เชื่อมกับ LINE")}</p>
        <p className="truncate text-[16px] font-bold text-ink">{step.line.name || "LINE"}</p>
      </div>
    </div>
  );

  if (step.kind === "patient") {
    const valid = hn.trim().length > 0 && /^0\d{9}$/.test(phoneDigits);
    return (
      <form onSubmit={submitPatient} className={shell}>
        {back}
        <h1 className="mt-8 text-[30px] font-bold text-ink md:mt-6 md:text-[28px]">{t("ข้อมูลผู้ป่วย")}</h1>
        {lineChip}
        <div className="mt-6 space-y-6">
          <div>
            <Label htmlFor="hn">{t("HN (รหัสผู้ป่วย)")}</Label>
            <TextInput
              id="hn"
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
          <button type="submit" disabled={!valid || busy} className={primaryButtonClass}>
            {t("ขอรหัสจากคุณหมอ")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submitCode} className={shell}>
      {back}
      <h1 className="mt-8 text-[30px] font-bold text-ink md:mt-6 md:text-[28px]">{t("กรอกรหัสจากคุณหมอ")}</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-body">
        {t("รหัสขึ้นที่หน้าจอของคุณหมอ ให้คุณหมอดูว่าชื่อ LINE ตรงกับคุณ แล้วบอกรหัส")}
      </p>
      {lineChip}
      <div className={cx("mt-8", shaking && "animate-shake")} onAnimationEnd={() => setShaking(false)}>
        <OtpInput value={code} onChange={setCode} />
      </div>
      <p className="mt-3 text-[14px] text-muted">Ref: {step.ref}</p>
      <div className="mt-auto pt-12 md:pt-10">
        <FormError message={error} />
        <button type="submit" disabled={code.length !== OTP_LENGTH || busy} className={primaryButtonClass}>
          {t("ยืนยัน")}
        </button>
      </div>
    </form>
  );
}

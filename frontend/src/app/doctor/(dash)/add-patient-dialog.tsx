"use client";

import { useRef, useState } from "react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { dashInput, primaryBtn, secondaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { addPatient } from "@/lib/doctor/data";
import { cx, formatPhone, onlyDigits } from "@/lib/format";

/** "+ เพิ่มผู้ป่วย" button and its pop-up: the clinic adds a patient by HN + mobile number. */
export function AddPatientButton({ onAdded }: { onAdded: (hn: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [hn, setHn] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const phoneDigits = onlyDigits(phone);
  const valid = hn.trim().length > 0 && /^0\d{9}$/.test(phoneDigits);

  const open = () => {
    setHn("");
    setPhone("");
    setError("");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const h = hn.trim();
    if (!h) return setError("กรอก HN");
    if (!/^0\d{9}$/.test(phoneDigits)) return setError("เบอร์มือถือต้องเป็น 10 หลัก ขึ้นต้นด้วย 0");
    setSaving(true);
    try {
      await addPatient(h, phoneDigits);
    } catch (err) {
      // e.g. "HN … มีอยู่ในระบบแล้ว" from the backend
      setError(errorMessage(err));
      return;
    } finally {
      setSaving(false);
    }
    close();
    onAdded(h);
  };

  return (
    <>
      <button type="button" onClick={open} className={primaryBtn}>
        <PlusIcon size={22} strokeWidth={2.4} />
        เพิ่มผู้ป่วย
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="add-patient-title"
        // Click on the backdrop closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto w-[calc(100%-32px)] max-w-[480px] rounded-[24px] bg-surface p-0 text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)] backdrop:bg-[#2A1F2D]/40"
      >
        <form onSubmit={submit} noValidate className="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="add-patient-title" className="text-[24px] font-bold">
                เพิ่มผู้ป่วย
              </h2>
              <p className="mt-1 text-[15px] text-muted">ผู้ป่วยใช้ HN และเบอร์นี้เข้าสู่ระบบในแอป</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="ปิด"
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-tint-1 hover:text-ink"
            >
              <CloseIcon size={22} />
            </button>
          </div>

          <label htmlFor="add-hn" className="mt-6 mb-2 block text-[16px] font-bold">
            HN (รหัสผู้ป่วย)
          </label>
          <input
            id="add-hn"
            autoFocus
            autoComplete="off"
            value={hn}
            maxLength={50}
            onChange={(e) => {
              setHn(e.target.value);
              setError("");
            }}
            placeholder="เช่น 6701234"
            className={cx(dashInput, "h-14 text-[17px]")}
          />

          <label htmlFor="add-phone" className="mt-5 mb-2 block text-[16px] font-bold">
            เบอร์มือถือ
          </label>
          <input
            id="add-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            value={phone}
            onChange={(e) => {
              setPhone(formatPhone(e.target.value));
              setError("");
            }}
            placeholder="08X-XXX-XXXX"
            className={cx(dashInput, "h-14 text-[17px] tabular-nums")}
          />

          <p className="mt-5 rounded-[14px] bg-tint-1 px-4 py-3 text-[14px] leading-relaxed text-body">
            ครั้งแรกผู้ป่วยเชื่อม LINE ที่คลินิก แล้วกด &quot;ขอรหัสจากคุณหมอ&quot; รหัสจะขึ้นที่หน้ารายชื่อผู้ป่วยให้คุณหมอบอกผู้ป่วย จากนั้นผู้ป่วยกรอกข้อมูลส่วนตัวในแอปเอง
          </p>

          <p role="alert" className={error ? "mt-4 text-[15px] font-bold text-missed" : "sr-only"}>
            {error}
          </p>

          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={close} className={secondaryBtn}>
              ยกเลิก
            </button>
            <button type="submit" disabled={!valid || saving} className={primaryBtn}>
              {saving ? "กำลังเพิ่ม…" : "เพิ่มผู้ป่วย"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

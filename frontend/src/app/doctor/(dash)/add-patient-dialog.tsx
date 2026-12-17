"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { dashInput, primaryBtn, secondaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { addPatient, editPatient, removePatient, type PatientRow } from "@/lib/doctor/data";
import { cx, formatPhone, onlyDigits } from "@/lib/format";

/** "+ เพิ่มผู้ป่วย" button and its pop-up: the clinic adds a patient by HN + mobile number. */
export function AddPatientButton({ onAdded }: { onAdded: (hn: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={primaryBtn}>
        <PlusIcon size={22} strokeWidth={2.4} />
        เพิ่มผู้ป่วย
      </button>
      {open ? <PatientDialog onClosed={() => setOpen(false)} onDone={onAdded} /> : null}
    </>
  );
}

/** "แก้ไข" on a patient who hasn't registered yet: fix the HN or number, or remove a patient added by mistake. */
export function EditPatientButton({ patient }: { patient: PatientRow }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full px-3 py-1.5 text-[15px] font-bold text-accent hover:bg-tint-1"
      >
        แก้ไข
      </button>
      {open ? <PatientDialog patient={patient} onClosed={() => setOpen(false)} /> : null}
    </>
  );
}

/** Mounted only while open (fresh fields every time); opens itself as a modal. */
function PatientDialog({
  patient,
  onDone,
  onClosed,
}: {
  /** set = edit this patient, otherwise add a new one */
  patient?: PatientRow;
  onDone?: (hn: string) => void;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    // React runs this twice in development; a second showModal() on an open dialog throws in some browsers (Safari).
    if (d && !d.open) d.showModal();
  }, []);
  const editing = !!patient;
  const [hn, setHn] = useState(patient?.hn ?? "");
  const [phone, setPhone] = useState(patient ? formatPhone(patient.phone) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const phoneDigits = onlyDigits(phone);
  const valid = hn.trim().length > 0 && /^0\d{9}$/.test(phoneDigits);
  const unchanged = editing && hn.trim() === patient.hn && phoneDigits === patient.phone;
  const close = () => {
    if (!saving) dialog.current?.close();
  };
  const id = editing ? `edit-${patient.id}` : "add";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const h = hn.trim();
    if (!h) return setError("กรอก HN");
    if (!/^0\d{9}$/.test(phoneDigits)) return setError("เบอร์มือถือต้องเป็น 10 หลัก ขึ้นต้นด้วย 0");
    setSaving(true);
    try {
      if (editing) await editPatient(patient.id, h, phoneDigits);
      else await addPatient(h, phoneDigits);
    } catch (err) {
      // e.g. "HN … มีอยู่ในระบบแล้ว" from the backend
      setError(errorMessage(err));
      return;
    } finally {
      setSaving(false);
    }
    dialog.current?.close();
    onDone?.(h);
  };

  const remove = async () => {
    if (!editing || saving) return;
    setSaving(true);
    try {
      await removePatient(patient.id);
    } catch (err) {
      setError(errorMessage(err));
      setConfirmingDelete(false);
      return;
    } finally {
      setSaving(false);
    }
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      // Click on the backdrop closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onCancel={(e) => {
        if (saving) e.preventDefault();
      }}
      onClose={onClosed}
      className="m-auto w-[calc(100%-32px)] max-w-[480px] rounded-[24px] bg-surface p-0 text-left text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)] backdrop:bg-[#2A1F2D]/40"
    >
      <form onSubmit={submit} noValidate className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={`${id}-title`} className="text-[24px] font-bold">
              {editing ? "แก้ไขผู้ป่วย" : "เพิ่มผู้ป่วย"}
            </h2>
            <p className="mt-1 text-[15px] text-muted">
              {editing
                ? "แก้ได้จนกว่าผู้ป่วยจะลงทะเบียนในแอป"
                : "ผู้ป่วยใช้ HN และเบอร์นี้เข้าสู่ระบบในแอป"}
            </p>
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

        <label htmlFor={`${id}-hn`} className="mt-6 mb-2 block text-[16px] font-bold">
          HN (รหัสผู้ป่วย)
        </label>
        <input
          id={`${id}-hn`}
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

        <label htmlFor={`${id}-phone`} className="mt-5 mb-2 block text-[16px] font-bold">
          เบอร์มือถือ
        </label>
        <input
          id={`${id}-phone`}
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

        {editing ? null : (
          <p className="mt-5 rounded-[14px] bg-tint-1 px-4 py-3 text-[14px] leading-relaxed text-body">
            ครั้งแรกผู้ป่วยเชื่อม LINE ที่คลินิก แล้วกด &quot;ขอรหัสจากคุณหมอ&quot; รหัสจะขึ้นที่หน้ารายชื่อผู้ป่วยให้คุณหมอบอกผู้ป่วย จากนั้นผู้ป่วยกรอกข้อมูลส่วนตัวในแอปเอง
          </p>
        )}

        <p role="alert" className={error ? "mt-4 text-[15px] font-bold text-missed" : "sr-only"}>
          {error}
        </p>

        {editing && confirmingDelete ? (
          <div className="mt-6 rounded-[16px] bg-missed-bg p-4">
            <p className="text-[15px] font-bold text-missed">ลบ HN {patient.hn} ออกจากรายชื่อ?</p>
            <p className="mt-1 text-[14px] text-body">ผู้ป่วยจะเข้าสู่ระบบด้วย HN และเบอร์นี้ไม่ได้อีก ถ้าเพิ่มผิดคนให้เพิ่มใหม่ภายหลัง</p>
            <div className="mt-3 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmingDelete(false)} disabled={saving} className={secondaryBtn}>
                ไม่ลบ
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                className="h-12 rounded-[14px] bg-missed px-5 text-[16px] font-bold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "กำลังลบ…" : "ลบผู้ป่วย"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            {editing ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={saving}
                className="mr-auto text-[15px] font-bold text-missed hover:underline"
              >
                ลบผู้ป่วยนี้
              </button>
            ) : null}
            <button type="button" onClick={close} className={secondaryBtn}>
              ยกเลิก
            </button>
            <button type="submit" disabled={!valid || unchanged || saving} className={primaryBtn}>
              {saving ? "กำลังบันทึก…" : editing ? "บันทึก" : "เพิ่มผู้ป่วย"}
            </button>
          </div>
        )}
      </form>
    </dialog>
  );
}

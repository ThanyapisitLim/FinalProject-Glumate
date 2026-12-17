"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronLeftIcon, CloseIcon } from "@/components/icons";
import { RxChangeList } from "@/components/doctor/rx-changes";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle, dashInput, primaryBtn, secondaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { addPrescription, type DoctorPatient, type RxItem } from "@/lib/doctor/data";
import { INJECT_SITES, INJECT_TIMES, INSULINS } from "@/lib/doctor/insulin";
import { useSignedInDoctor } from "@/lib/doctor/session";
import { addDays, cx, formatDateYear, fromIsoDate, toIsoDate } from "@/lib/format";
import { prescriptionChanges } from "@/lib/prescription-changes";

type Row = {
  key: string;
  insulin: string;
  kind: string;
  /** null = added in this prescription */
  oldDose: number | null;
  oldTime: string | null;
  dose: string;
  injectTime: string;
  injectSite: string;
  stopped: boolean;
};

const MAX_DOSE = 200;

/** Why this row's dose can't be sent, or null. Same rule as the backend (> 0, ≤ 200, one decimal). */
function doseError(r: Row) {
  if (r.stopped) return null;
  if (r.dose === "") return "กรอกขนาดยา";
  if (!/^\d{1,3}(\.\d)?$/.test(r.dose)) return "ใช้ตัวเลข ทศนิยมได้ 1 ตำแหน่ง เช่น 2.5";
  const n = Number(r.dose);
  if (n <= 0) return "ขนาดยาต้องมากกว่า 0";
  if (n > MAX_DOSE) return `ไม่เกิน ${MAX_DOSE} ยูนิต`;
  return null;
}

/** Digits and one decimal place only ("2.5" stays 2.5, never 25). */
function cleanDose(v: string) {
  const [whole, ...rest] = v.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole.slice(0, 3)}.${rest.join("").slice(0, 1)}` : whole.slice(0, 3);
}

export function NewRxForm({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  // Next keeps this screen mounted between visits: start a fresh form from the latest regimen whenever a
  // prescription is added, instead of showing the one just sent.
  return <Form key={`${p.id}:${p.prescriptions[0]?.id ?? "none"}`} patient={p} />;
}

function Form({ patient: p }: { patient: DoctorPatient }) {
  const doctorName = useSignedInDoctor()?.name ?? "";
  const router = useRouter();
  const back = `/doctor/patients/${p.id}/meds`;
  const [rows, setRows] = useState<Row[]>(() =>
    (p.prescriptions[0]?.items ?? []).map((i, n) => ({
      key: `old-${n}`,
      insulin: i.insulin,
      kind: i.kind,
      oldDose: i.doseUnits,
      oldTime: i.injectTime,
      dose: String(i.doseUnits),
      injectTime: i.injectTime,
      injectSite: i.injectSite,
      stopped: false,
    })),
  );
  const [adding, setAdding] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(() => toIsoDate(addDays(new Date(), 1)));
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  /** After the first "send": show every row's dose error, not only the ones typed in. */
  const [tried, setTried] = useState(false);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const [confirmError, setConfirmError] = useState("");

  const patch = (key: string, change: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)));

  const active = rows.filter((r) => !r.stopped);
  const items: RxItem[] = active.map((r) => ({
    insulin: r.insulin,
    kind: r.kind,
    doseUnits: Number(r.dose),
    injectTime: r.injectTime,
    injectSite: r.injectSite,
  }));
  const previous = p.prescriptions[0]?.items;
  const changed =
    rows.some((r) => r.stopped || r.oldDose === null || Number(r.dose) !== r.oldDose || r.injectTime !== r.oldTime) ||
    note.trim() !== "";

  /** Checks the form, then asks the doctor to confirm what the patient will get. */
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setTried(true);
    if (!active.length) {
      setError("คำสั่งยาต้องมีอินซูลินอย่างน้อย 1 รายการ ถ้าหยุดยาทั้งหมด ให้แจ้งผู้ป่วยทางแชท");
      return;
    }
    const bad = active.filter((r) => doseError(r));
    if (bad.length) {
      setError(`ขนาดยาไม่ถูกต้อง: ${bad.map((r) => r.insulin).join(", ")}`);
      document.getElementById(`${bad[0].key}-dose`)?.focus();
      return;
    }
    if (!changed) {
      setError("ยังไม่ได้ปรับอะไรจากคำสั่งยาเดิม");
      return;
    }
    setError("");
    setConfirmError("");
    confirmDialog.current?.showModal();
  };

  const send = async () => {
    if (saving) return;
    setSaving(true);
    setConfirmError("");
    try {
      await addPrescription(p.id, { effectiveFrom, items, note: note.trim() });
    } catch (err) {
      setConfirmError(errorMessage(err));
      setSaving(false);
      return;
    }
    router.push(back);
  };

  return (
    <>
      <Link href={back} className="mb-4 inline-flex h-10 items-center gap-1 text-[16px] font-bold text-accent">
        <ChevronLeftIcon size={20} strokeWidth={2.2} />
        ประวัติยา
      </Link>
      <PageTitle
        title="สั่งยาใหม่"
        subtitle="คำสั่งยา 1 ครั้ง = การ์ด 1 ใบในหน้ายาของผู้ป่วย · เมื่อส่งแล้วจะต่อท้ายบนสุดของประวัติยา"
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5 md:p-7">
          <form onSubmit={submit} noValidate>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[22px] font-bold text-ink">คำสั่งยาครั้งใหม่</h2>
              <p className="text-[15px] text-muted">
                บันทึกโดย {doctorName} (บัญชี Google)
              </p>
            </div>
            <p className="mt-3 text-[16px] text-muted">
              {rows.length ? "เริ่มจาก regimen ปัจจุบัน แก้เฉพาะตัวที่ต้องการปรับ" : "ผู้ป่วยยังไม่มียา เลือก insulin ที่จะเริ่ม"}
            </p>

            <div className="mt-5 space-y-4">
              {rows.map((r) => (
                <RowEditor
                  key={r.key}
                  row={r}
                  showError={tried || r.dose !== ""}
                  onChange={(c) => {
                    patch(r.key, c);
                    setError("");
                  }}
                  onRemove={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                />
              ))}
            </div>

            <div className="mt-4 rounded-[18px] border-2 border-dashed border-primary bg-tint-1/60 p-5">
              <label htmlFor="add-insulin" className="mb-2 block text-[16px] font-bold text-ink">
                เพิ่ม Insulin
              </label>
              <div className="flex flex-wrap gap-3">
                <select
                  id="add-insulin"
                  value={adding}
                  onChange={(e) => setAdding(e.target.value)}
                  className={cx(dashInput, "min-w-[220px] flex-1")}
                >
                  <option value="">เลือก Insulin…</option>
                  {INSULINS.map((i) => (
                    <option key={i.insulin} value={i.insulin}>
                      {i.insulin} · {i.kind}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!adding}
                  onClick={() => {
                    const found = INSULINS.find((i) => i.insulin === adding);
                    if (!found) return;
                    setRows((rs) => [
                      ...rs,
                      {
                        key: `new-${Date.now()}`,
                        insulin: found.insulin,
                        kind: found.kind,
                        oldDose: null,
                        oldTime: null,
                        dose: "",
                        injectTime: INJECT_TIMES[0],
                        injectSite: INJECT_SITES[0],
                        stopped: false,
                      },
                    ]);
                    setAdding("");
                  }}
                  className="h-12 rounded-[14px] bg-tint-3 px-5 text-[16px] font-bold text-accent transition hover:bg-primary-surface disabled:opacity-50"
                >
                  + เพิ่มในคำสั่งยา
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
              <label>
                <span className="mb-2 block text-[16px] font-bold text-ink">วันที่เริ่ม regimen ใหม่</span>
                <input
                  type="date"
                  required
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className={dashInput}
                />
              </label>
              <label>
                <span className="mb-2 block text-[16px] font-bold text-ink">
                  หมายเหตุถึงผู้ป่วย <span className="font-normal text-muted">(แสดงในแอปเป็น &quot;หมายเหตุ&quot;)</span>
                </span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={300}
                  placeholder="เช่น ฉีดก่อนนอนทุกคืน เวลาเดิม"
                  className={dashInput}
                />
              </label>
            </div>

            <p role="alert" className={error ? "mt-4 text-[15px] font-bold text-missed" : "sr-only"}>
              {error}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Link href={back} className={secondaryBtn}>
                ยกเลิก
              </Link>
              <button type="submit" disabled={saving} className={cx(primaryBtn, "h-14 px-8 text-[17px]")}>
                ตรวจแล้วส่งคำสั่งยา
              </button>
            </div>
          </form>
        </Card>

        <aside className="max-w-[420px] xl:sticky xl:top-[100px] xl:self-start">
          <p className="mb-3 text-[16px] font-bold text-body">ตัวอย่างที่ผู้ป่วยจะเห็นในแอป</p>
          <div className="rounded-[24px] border-[1.5px] border-divider bg-tint-1/60 p-4">
            <div className="rounded-[20px] bg-surface p-5 shadow-card">
              <p className="text-[20px] font-bold text-ink">
                {effectiveFrom ? formatDateYear(fromIsoDate(effectiveFrom)) : "–"}
              </p>
              <p className="text-[15px] text-muted">{doctorName}</p>
              <div className="mt-4 space-y-3">
                {items.length ? (
                  items.map((i, n) => (
                    <div key={`${n}-${i.insulin}-${i.injectTime}`} className="flex items-center justify-between rounded-[14px] bg-tint-1 px-4 py-3">
                      <div>
                        <p className="text-[16px] font-bold text-ink">{i.insulin}</p>
                        <p className="text-[14px] text-muted">{i.injectTime}</p>
                      </div>
                      <p className="text-accent">
                        <span className="text-[24px] font-bold">{i.doseUnits > 0 && i.doseUnits <= MAX_DOSE ? i.doseUnits : "–"}</span>{" "}
                        <span className="text-[13px] font-bold">ยูนิต</span>
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-[14px] bg-tint-1 px-4 py-3 text-[15px] text-muted">หยุดยาทั้งหมด</p>
                )}
              </div>
              {note.trim() ? (
                <p className="mt-4 rounded-[14px] bg-notice-bg px-4 py-3 text-[14px] text-notice">
                  <b>หมายเหตุ:</b> {note.trim()}
                </p>
              ) : null}
            </div>
          </div>
        </aside>
      </div>

      <dialog
        ref={confirmDialog}
        aria-labelledby="confirm-rx-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) confirmDialog.current?.close();
        }}
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
        className="m-auto w-[calc(100%-32px)] max-w-[560px] rounded-[24px] bg-surface p-0 text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)] backdrop:bg-[#2A1F2D]/40"
      >
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="confirm-rx-title" className="text-[24px] font-bold">
                ตรวจคำสั่งยาก่อนส่ง
              </h2>
              <p className="mt-1 text-[15px] text-muted">
                {p.hn} · เริ่ม {effectiveFrom ? formatDateYear(fromIsoDate(effectiveFrom)) : "–"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => confirmDialog.current?.close()}
              disabled={saving}
              aria-label="ปิด"
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-tint-1 hover:text-ink disabled:opacity-50"
            >
              <CloseIcon size={22} />
            </button>
          </div>

          <div className="mt-5 rounded-[18px] border-[1.5px] border-divider px-4">
            <RxChangeList changes={prescriptionChanges(items, previous)} />
          </div>
          {note.trim() ? (
            <p className="mt-4 rounded-[14px] bg-notice-bg px-4 py-3 text-[15px] text-notice">
              <b>หมายเหตุถึงผู้ป่วย:</b> {note.trim()}
            </p>
          ) : null}

          <p className="mt-4 text-[15px] leading-relaxed text-body">
            ผู้ป่วยจะเห็นคำสั่งนี้ในแอปทันทีหลังกดส่ง และแก้ไขหรือลบไม่ได้ ถ้าผิดต้องสั่งยาใหม่อีกครั้ง
          </p>

          <p role="alert" className={confirmError ? "mt-4 text-[15px] font-bold text-missed" : "sr-only"}>
            {confirmError}
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => confirmDialog.current?.close()} disabled={saving} className={secondaryBtn}>
              กลับไปแก้
            </button>
            <button type="button" onClick={send} disabled={saving} className={cx(primaryBtn, "px-7")}>
              {saving ? "กำลังส่ง…" : "ยืนยัน ส่งให้ผู้ป่วย"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

function RowEditor({
  row: r,
  showError,
  onChange,
  onRemove,
}: {
  row: Row;
  showError: boolean;
  onChange: (c: Partial<Row>) => void;
  onRemove: () => void;
}) {
  const dose = Number(r.dose);
  const err = showError ? doseError(r) : null;
  const status = r.stopped
    ? { text: "หยุดยา", cls: "bg-missed-bg text-missed" }
    : r.oldDose === null
      ? { text: "เพิ่มใหม่", cls: "bg-low-bg text-low" }
      : !doseError(r) && dose !== r.oldDose
        ? { text: `ปรับ ${r.oldDose} → ${dose}`, cls: "bg-high-bg text-high" }
        : { text: "คงเดิม", cls: "bg-tint-2 text-on-primary" };
  const id = r.key;

  return (
    <fieldset
      className={cx(
        "@container rounded-[18px] border-[1.5px] p-5",
        err ? "border-missed" : "border-divider",
        r.stopped && "bg-tint-1/50",
      )}
    >
      <legend className="sr-only">{r.insulin}</legend>
      <div className="flex flex-wrap items-center gap-3">
        <p className={cx("text-[19px] font-bold", r.stopped ? "text-muted line-through" : "text-ink")}>{r.insulin}</p>
        <p className="text-[15px] text-muted">{r.kind}</p>
        <span className={cx("rounded-full px-3 py-1 text-[14px] font-bold", status.cls)}>{status.text}</span>
        <button
          type="button"
          onClick={r.oldDose === null ? onRemove : () => onChange({ stopped: !r.stopped })}
          className="ml-auto text-[15px] font-bold text-missed hover:underline"
        >
          {r.oldDose === null ? "เอาออก" : r.stopped ? "ใช้ยาต่อ" : "หยุดยานี้"}
        </button>
      </div>
      {!r.stopped ? (
        <div className="mt-4 grid gap-3 @md:grid-cols-2 @3xl:grid-cols-4">
          <div>
            <p className="mb-2 text-[15px] font-bold text-ink">ขนาดยาเดิม</p>
            <p className="flex h-12 items-center rounded-xl bg-tint-1 px-4 text-[17px] font-bold text-muted">
              {r.oldDose === null ? "–" : `${r.oldDose} ยูนิต`}
            </p>
          </div>
          <label htmlFor={`${id}-dose`}>
            <span className="mb-2 block text-[15px] font-bold text-ink">ขนาดยาใหม่ (ยูนิต)</span>
            <input
              id={`${id}-dose`}
              inputMode="decimal"
              autoComplete="off"
              value={r.dose}
              onChange={(e) => onChange({ dose: cleanDose(e.target.value) })}
              aria-invalid={err ? true : undefined}
              aria-describedby={err ? `${id}-dose-error` : undefined}
              className={cx(dashInput, "text-[17px] font-bold", err && "border-missed focus:border-missed")}
            />
            {err ? (
              <span id={`${id}-dose-error`} className="mt-1.5 block text-[14px] font-bold text-missed">
                {err}
              </span>
            ) : null}
          </label>
          <label htmlFor={`${id}-time`}>
            <span className="mb-2 block text-[15px] font-bold text-ink">เวลาฉีด</span>
            <select id={`${id}-time`} value={r.injectTime} onChange={(e) => onChange({ injectTime: e.target.value })} className={dashInput}>
              {[...new Set([r.injectTime, ...INJECT_TIMES])].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label htmlFor={`${id}-site`}>
            <span className="mb-2 block text-[15px] font-bold text-ink">ตำแหน่งฉีด</span>
            <select id={`${id}-site`} value={r.injectSite} onChange={(e) => onChange({ injectSite: e.target.value })} className={dashInput}>
              {[...new Set([r.injectSite, ...INJECT_SITES])].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
    </fieldset>
  );
}

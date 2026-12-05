"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeftIcon } from "@/components/icons";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle, dashInput, primaryBtn, secondaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { addPrescription, type DoctorPatient, type RxItem } from "@/lib/doctor/data";
import { INJECT_SITES, INJECT_TIMES, INSULINS } from "@/lib/doctor/insulin";
import { useSignedInDoctor } from "@/lib/doctor/session";
import { addDays, cx, formatDateYear, fromIsoDate, toIsoDate } from "@/lib/format";

type Row = {
  key: string;
  insulin: string;
  kind: string;
  /** null = added in this prescription */
  oldDose: number | null;
  dose: string;
  injectTime: string;
  injectSite: string;
  stopped: boolean;
};

export function NewRxForm({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  return <Form key={p.id} patient={p} />;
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
  const changed =
    rows.some((r) => r.stopped || r.oldDose === null || Number(r.dose) !== r.oldDose) || note.trim() !== "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!active.length) {
      setError("คำสั่งยาต้องมีอินซูลินอย่างน้อย 1 รายการ ถ้าหยุดยาทั้งหมด ให้แจ้งผู้ป่วยทางแชท");
      return;
    }
    if (active.some((r) => !(Number(r.dose) > 0) || Number(r.dose) > 200)) {
      setError("กรอกขนาดยาเป็นตัวเลข 1–200 ยูนิต");
      return;
    }
    if (!changed) {
      setError("ยังไม่ได้ปรับอะไรจากคำสั่งยาเดิม");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await addPrescription(p.id, { effectiveFrom, items, note: note.trim() });
    } catch (err) {
      setError(errorMessage(err));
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
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_340px]">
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
                  onChange={(c) => patch(r.key, c)}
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
                {saving ? "กำลังส่ง…" : "ส่งคำสั่งยาให้ผู้ป่วย"}
              </button>
            </div>
          </form>
        </Card>

        <aside className="max-w-[420px] 2xl:sticky 2xl:top-[100px] 2xl:self-start">
          <p className="mb-3 text-[16px] font-bold text-body">ตัวอย่างที่ผู้ป่วยจะเห็นในแอป</p>
          <div className="rounded-[24px] border-[1.5px] border-divider bg-tint-1/60 p-4">
            <div className="rounded-[20px] bg-surface p-5 shadow-card">
              <p className="text-[20px] font-bold text-ink">
                {effectiveFrom ? formatDateYear(fromIsoDate(effectiveFrom)) : "–"}
              </p>
              <p className="text-[15px] text-muted">{doctorName}</p>
              <div className="mt-4 space-y-3">
                {items.length ? (
                  items.map((i) => (
                    <div key={`${i.insulin}-${i.injectTime}`} className="flex items-center justify-between rounded-[14px] bg-tint-1 px-4 py-3">
                      <div>
                        <p className="text-[16px] font-bold text-ink">{i.insulin}</p>
                        <p className="text-[14px] text-muted">{i.injectTime}</p>
                      </div>
                      <p className="text-accent">
                        <span className="text-[24px] font-bold">{i.doseUnits > 0 ? i.doseUnits : "–"}</span>{" "}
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
    </>
  );
}

function RowEditor({
  row: r,
  onChange,
  onRemove,
}: {
  row: Row;
  onChange: (c: Partial<Row>) => void;
  onRemove: () => void;
}) {
  const dose = Number(r.dose);
  const status = r.stopped
    ? { text: "หยุดยา", cls: "bg-missed-bg text-missed" }
    : r.oldDose === null
      ? { text: "เพิ่มใหม่", cls: "bg-low-bg text-low" }
      : dose > 0 && dose !== r.oldDose
        ? { text: `ปรับ ${r.oldDose} → ${dose}`, cls: "bg-high-bg text-high" }
        : { text: "คงเดิม", cls: "bg-tint-2 text-on-primary" };
  const id = r.key;

  return (
    <fieldset className={cx("rounded-[18px] border-[1.5px] border-divider p-5", r.stopped && "bg-tint-1/50")}>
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              inputMode="numeric"
              value={r.dose}
              onChange={(e) => onChange({ dose: e.target.value.replace(/\D/g, "").slice(0, 3) })}
              className={cx(dashInput, "text-[17px] font-bold")}
            />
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

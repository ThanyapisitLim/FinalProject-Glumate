"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { slotText, thresholdWords } from "@/lib/doctor/derive";
import { cx, formatFullDate, formatShortDate, formatTime, fromIsoDate } from "@/lib/format";
import type { GlucoseStatus, Threshold } from "@/lib/glucose";
import { lateEntryMinutes, type Reading } from "@/lib/logbook";

const STATUS: Record<GlucoseStatus, { text: string; className: string }> = {
  ok: { text: "✓ อยู่ในเกณฑ์", className: "bg-ok-bg text-ok" },
  high: { text: "↑ สูงกว่าเกณฑ์", className: "bg-high-bg text-high" },
  low: { text: "↓ ต่ำกว่าเกณฑ์", className: "bg-low-bg text-low" },
};

const savedText = (iso: string) => `${formatShortDate(new Date(iso))} ${formatTime(new Date(iso))} น.`;

/** "5 ชม." / "2 วัน" */
export function lateText(minutes: number) {
  return minutes >= 24 * 60 ? `${Math.floor(minutes / (24 * 60))} วัน` : `${Math.floor(minutes / 60)} ชม.`;
}

/** Everything the patient filled in for one reading (app/(task)/record). Mounted only while open. */
export function ReadingDialog({
  reading: r,
  status,
  threshold,
  onClosed,
}: {
  reading: Reading;
  status: GlucoseStatus;
  threshold: Threshold;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    // React runs this twice in development; a second showModal() on an open dialog throws in some browsers (Safari).
    if (d && !d.open) d.showModal();
  }, []);
  const close = () => dialog.current?.close();

  const late = lateEntryMinutes(r);
  const edited = r.editedAt.slice(0, 16) !== r.recordedAt.slice(0, 16);
  const s = STATUS[status];

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`reading-${r.id}-title`}
      // Click on the backdrop closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onClose={onClosed}
      className="m-auto w-[calc(100%-32px)] max-w-[520px] rounded-[24px] bg-surface p-0 text-left text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)] backdrop:bg-[#2A1F2D]/40"
    >
      <div className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={`reading-${r.id}-title`} className="text-[22px] leading-tight font-bold">
              {slotText(r.testType, r.meal)}
            </h2>
            <p className="mt-1 text-[15px] text-muted">{formatFullDate(fromIsoDate(r.date))}</p>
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

        <div className={cx("mt-5 flex flex-wrap items-end justify-between gap-3 rounded-[18px] px-5 py-4", s.className)}>
          <p className="leading-none">
            <span className="text-[40px] font-bold tabular-nums">{r.value}</span>
            <span className="ml-1.5 text-[16px] font-semibold">mg/dL</span>
          </p>
          <p className="text-right text-[15px] leading-snug">
            <span className="block font-bold">{s.text}</span>
            <span className="block">เกณฑ์ {thresholdWords(threshold)}</span>
          </p>
        </div>

        <dl className="mt-5 divide-y divide-divider">
          <Row label="เวลาที่ตรวจ">{r.time} น.</Row>
          <Row label="บันทึกเมื่อ">
            {savedText(r.recordedAt)}
            {late ? (
              <span className="ml-2 inline-flex items-center rounded-full bg-tint-2 px-2.5 py-0.5 text-[13px] font-bold text-body">
                กรอกย้อนหลัง {lateText(late)}
              </span>
            ) : null}
            {edited ? <span className="block text-[14px] text-muted">แก้ไขล่าสุด {savedText(r.editedAt)}</span> : null}
          </Row>
          <Row label="อาหารมื้อนี้">
            <Text value={r.food} />
          </Row>
          <Row label="หมายเหตุเพิ่มเติม">
            <Text value={r.note} />
          </Row>
        </dl>

        {r.photo ? (
          <figure className="mt-4">
            <figcaption className="mb-2 text-[15px] font-semibold text-muted">รูปอาหาร</figcaption>
            <a href={r.photo} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[16px] bg-tint-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by our API behind the doctor's cookie */}
              <img src={r.photo} alt={`รูปอาหาร ${slotText(r.testType, r.meal)}`} className="max-h-[360px] w-full object-contain" />
            </a>
          </figure>
        ) : null}
      </div>
    </dialog>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-3 text-[16px]">
      <dt className="font-semibold text-muted">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function Text({ value }: { value: string }) {
  return value.trim() ? (
    <span className="whitespace-pre-wrap break-words">{value}</span>
  ) : (
    <span className="text-muted">ไม่ได้กรอก</span>
  );
}

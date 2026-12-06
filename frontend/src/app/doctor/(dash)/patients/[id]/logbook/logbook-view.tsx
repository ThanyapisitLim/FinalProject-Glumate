"use client";

import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle } from "@/components/doctor/ui";
import { MEALS, MEAL_LABEL, TEST_TYPES, TYPE_LABEL_LONG, thresholdWords } from "@/lib/doctor/derive";
import { weekdayText } from "@/lib/doctor/dates";
import type { DoctorPatient } from "@/lib/doctor/data";
import {
  addDays,
  cx,
  daysBetween,
  formatDateRange,
  formatMonthShort,
  formatShortDate,
  formatTime,
  fromIsoDate,
  toIsoDate,
} from "@/lib/format";
import type { TestType } from "@/lib/glucose";
import { lateEntryMinutes } from "@/lib/logbook";
import { planStart, slotState, type SlotState } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";

/** Same paging as the patient's logbook (app/(main)/logbook): 15 days, counted from the plan's first day. */
const PAGE_DAYS = 15;

const GROUP_HEAD: Record<TestType, string> = {
  pre: "bg-pre-bg text-pre",
  pp1h: "bg-pp1-bg text-pp1",
  pp2h: "bg-pp2-bg text-pp2",
};

export function LogbookView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  return <Logbook key={p.id} patient={p} />;
}

function Logbook({ patient: p }: { patient: DoctorPatient }) {
  const now = new Date(useNow(60_000));
  const [chosenPage, setPage] = useState<number | null>(null); // null = the page with today

  const todayIso = toIsoDate(now);
  // Page 0 starts on the plan's first day, like the paper logbook and the patient's app.
  const dayOne = fromIsoDate(planStart(p.book) ?? todayIso);
  const currentPage = Math.max(0, Math.floor(daysBetween(dayOne, now) / PAGE_DAYS));
  const page = chosenPage ?? currentPage;
  const start = addDays(dayOne, page * PAGE_DAYS);
  const end = addDays(start, PAGE_DAYS - 1);
  // Oldest at the top, newest at the bottom: same as the patient's logbook.
  const days = Array.from({ length: PAGE_DAYS }, (_, i) => addDays(start, i));
  // Back to the plan's first day, or the oldest reading if it is earlier.
  const earliest = [planStart(p.book), ...p.readings.map((r) => r.date)]
    .filter((d) => d !== null)
    .reduce((a, b) => (a < b ? a : b), todayIso);
  const hasOlder = toIsoDate(start) > earliest;

  // Bring today into view when opening the current page.
  useEffect(() => {
    if (page === currentPage) document.getElementById("logbook-today")?.scrollIntoView({ block: "nearest" });
  }, [page, currentPage]);

  return (
    <>
      <PageTitle
        title="ตารางบันทึกน้ำตาล"
        subtitle="แบบเดียวกับที่ผู้ป่วยเห็นในแอป"
        action={
          <div className="flex h-14 items-center gap-1 rounded-[16px] border-[1.5px] border-line bg-surface px-2">
            <button
              type="button"
              onClick={() => setPage(page - 1)}
              disabled={!hasOlder}
              aria-label="ช่วงก่อนหน้า"
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-tint-1 disabled:opacity-30"
            >
              <ChevronLeftIcon size={22} strokeWidth={2.2} />
            </button>
            <span className="min-w-[180px] text-center text-[17px] font-bold text-ink">{formatDateRange(start, end)}</span>
            <button
              type="button"
              onClick={() => setPage(page + 1 === currentPage ? null : page + 1)}
              disabled={page >= currentPage}
              aria-label="ช่วงถัดไป"
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-tint-1 disabled:opacity-30"
            >
              <ChevronRightIcon size={22} strokeWidth={2.2} />
            </button>
          </div>
        }
      />

      <Card className="overflow-x-auto p-4 md:p-6">
        <table className="w-full min-w-[880px] border-separate border-spacing-1.5 text-center">
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="w-[110px] text-[15px] font-semibold text-muted">
                วันที่
              </th>
              {TEST_TYPES.map((type) => (
                <th key={type} scope="colgroup" colSpan={3} className={cx("rounded-[14px] px-2 py-3", GROUP_HEAD[type])}>
                  <span className="block text-[16px] font-bold">{TYPE_LABEL_LONG[type]}</span>
                  <span className="block text-[14px] font-normal">
                    {thresholdWords(p.thresholds[type])}
                    {type === "pre" ? " mg/dL" : ""}
                  </span>
                </th>
              ))}
            </tr>
            <tr>
              {TEST_TYPES.flatMap((type) =>
                MEALS.map((meal) => (
                  <th key={`${type}-${meal}`} scope="col" className="pb-2 text-[14px] font-normal text-muted">
                    {MEAL_LABEL[meal]}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => {
              const iso = toIsoDate(d);
              const today = iso === todayIso;
              return (
                <tr key={iso} id={today ? "logbook-today" : undefined}>
                  <th
                    scope="row"
                    className={cx("rounded-[12px] px-2 py-1.5 leading-tight", today ? "bg-primary text-on-primary" : "text-ink")}
                  >
                    <span className="block text-[16px] font-bold">
                      {d.getDate()} {formatMonthShort(d)}
                    </span>
                    <span className="block text-[13px] font-normal text-muted">{today ? "วันนี้" : weekdayText(d)}</span>
                  </th>
                  {TEST_TYPES.flatMap((type) =>
                    MEALS.map((meal) => <Cell key={`${type}-${meal}`} slot={slotState(p.book, { date: iso, meal, testType: type, now })} />),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        <Legend />
      </Card>
    </>
  );
}

const CELL = "h-[52px] min-w-[72px] rounded-[12px] text-[17px] font-bold tabular-nums";

/** Same states as the patient's logbook (lib/schedule.ts); "due" shows like "pending", "open" like a blank day. */
function Cell({ slot }: { slot: SlotState }) {
  switch (slot.kind) {
    case "reading": {
      const tone = { ok: "bg-ok-bg text-ok", high: "bg-high-bg text-high", low: "bg-low-bg text-low" }[slot.status];
      const mark = { ok: "", high: " ↑", low: " ↓" }[slot.status];
      const r = slot.reading;
      const late = lateEntryMinutes(r);
      const saved = new Date(r.recordedAt);
      const savedText = `${formatShortDate(saved)} ${formatTime(saved)} น.`;
      return (
        <td
          className={cx(CELL, tone, "relative")}
          title={`ตรวจ ${r.time} น. · บันทึกเมื่อ ${savedText}${late ? ` (ย้อนหลัง ${lateText(late)})` : ""}`}
        >
          {r.value}
          {mark ? <span className="text-[13px]">{mark}</span> : null}
          {late ? (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-ink/45" aria-label="กรอกย้อนหลัง" />
          ) : null}
        </td>
      );
    }
    case "missed":
      return (
        <td className={cx(CELL, "border-[2.5px] border-missed bg-surface text-missed")}>
          <span aria-hidden="true">!</span>
          <span className="sr-only">ลืมกรอก</span>
        </td>
      );
    case "due":
    case "pending":
      return (
        <td className={cx(CELL, "border-[1.5px] border-dashed border-pending-line bg-surface text-[14px] font-normal text-muted")}>
          {slot.time}
        </td>
      );
    case "open":
    case "none":
      return <td className={cx(CELL, "bg-[#FBF4F7]")} aria-label="ไม่อยู่ในตารางตรวจ" />;
  }
}

/** "5 ชม." / "2 วัน" */
function lateText(minutes: number) {
  return minutes >= 24 * 60 ? `${Math.floor(minutes / (24 * 60))} วัน` : `${Math.floor(minutes / 60)} ชม.`;
}

function Legend() {
  const items = [
    ["bg-ok-bg border-ok/30", "ในเกณฑ์"],
    ["bg-high-bg border-high/30", "สูงกว่าเกณฑ์ ↑"],
    ["bg-low-bg border-low/30", "ต่ำกว่าเกณฑ์ ↓"],
    ["bg-surface border-missed border-2", "ลืมกรอก"],
    ["bg-surface border-pending-line border-dashed", "ยังไม่ถึงเวลา"],
    ["bg-[#FBF4F7] border-divider", "ไม่อยู่ในตารางตรวจวันนั้น"],
  ];
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-body">
      {items.map(([box, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className={cx("size-4 rounded-[5px] border", box)} />
          {label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="grid size-4 place-items-center">
          <span className="size-2 rounded-full bg-ink/45" />
        </span>
        กรอกย้อนหลังเกิน 3 ชม. (ชี้ที่ช่องเพื่อดูเวลาที่บันทึก)
      </li>
    </ul>
  );
}

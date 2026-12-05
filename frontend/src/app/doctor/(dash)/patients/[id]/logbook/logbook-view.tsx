"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle } from "@/components/doctor/ui";
import {
  MEALS,
  MEAL_LABEL,
  TEST_TYPES,
  TYPE_LABEL_LONG,
  slotState,
  thresholdWords,
  currentPlan,
  type Slot,
} from "@/lib/doctor/derive";
import { weekdayText } from "@/lib/doctor/dates";
import { addDays, cx, formatDateRange, formatMonthShort, toIsoDate } from "@/lib/format";
import type { TestType } from "@/lib/glucose";
import { useNow } from "@/lib/use-now";

const PAGE_DAYS = 16;

const GROUP_HEAD: Record<TestType, string> = {
  pre: "bg-pre-bg text-pre",
  pp1h: "bg-pp1-bg text-pp1",
  pp2h: "bg-pp2-bg text-pp2",
};

export function LogbookView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  const now = new Date(useNow(60_000));
  const [page, setPage] = useState(0); // 0 = ends today, 1 = the 16 days before, …
  if (!p) return <PatientNotFound />;

  const end = addDays(now, -page * PAGE_DAYS);
  const start = addDays(end, -(PAGE_DAYS - 1));
  // Newest at the top.
  const days = Array.from({ length: PAGE_DAYS }, (_, i) => addDays(end, -i));
  const plan = currentPlan(p, now);

  const oldest = p.readings.reduce((a, r) => (r.date < a ? r.date : a), toIsoDate(now));
  const hasOlder = toIsoDate(start) > oldest || toIsoDate(start) > (p.plans[0]?.effectiveFrom ?? oldest);

  return (
    <>
      <PageTitle
        title="ตารางบันทึกน้ำตาล"
        subtitle="แบบเดียวกับที่ผู้ป่วยเห็นในแอป"
        action={
          <div className="flex h-14 items-center gap-1 rounded-[16px] border-[1.5px] border-line bg-surface px-2">
            <button
              type="button"
              onClick={() => setPage(page + 1)}
              disabled={!hasOlder}
              aria-label="ช่วงก่อนหน้า"
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-tint-1 disabled:opacity-30"
            >
              <ChevronLeftIcon size={22} strokeWidth={2.2} />
            </button>
            <span className="min-w-[180px] text-center text-[17px] font-bold text-ink">{formatDateRange(start, end)}</span>
            <button
              type="button"
              onClick={() => setPage(page - 1)}
              disabled={page === 0}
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
                    {thresholdWords(plan.thresholds[type])}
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
            {days.map((d, i) => {
              const iso = toIsoDate(d);
              const today = page === 0 && i === 0;
              return (
                <tr key={iso}>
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
                    MEALS.map((meal) => <Cell key={`${type}-${meal}`} slot={slotState(p, iso, meal, type, now)} />),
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

function Cell({ slot }: { slot: Slot }) {
  switch (slot.kind) {
    case "reading": {
      const tone = { ok: "bg-ok-bg text-ok", high: "bg-high-bg text-high", low: "bg-low-bg text-low" }[slot.status];
      const mark = { ok: "", high: " ↑", low: " ↓" }[slot.status];
      return (
        <td className={cx(CELL, tone)} title={`${slot.reading.time} น.`}>
          {slot.reading.value}
          {mark ? <span className="text-[13px]">{mark}</span> : null}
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
    case "pending":
      return (
        <td className={cx(CELL, "border-[1.5px] border-dashed border-pending-line bg-surface text-[14px] font-normal text-muted")}>
          {slot.time}
        </td>
      );
    case "none":
      return <td className={cx(CELL, "bg-[#FBF4F7]")} aria-label="ไม่อยู่ในตารางตรวจ" />;
  }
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
    </ul>
  );
}

"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { PageHeader } from "@/components/page-header";
import { CONTENT_WIDTH, Segmented } from "@/components/ui";
import { addDays, cx, formatDateRange, toIsoDate } from "@/lib/format";
import { MEALS, glucoseStatus, thresholdLabel, type TestType } from "@/lib/glucose";
import { useLogbook } from "@/lib/logbook";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { TrendChart, type TrendPoint } from "./trend-chart";
import { t } from "@/lib/i18n";

/** Rolling window ending today (logbook pages are counted from the plan's first day instead). */
const RANGE_DAYS = 16;
const TEST_TYPES: { value: TestType; label: string }[] = [
  { value: "pre", label: t("ก่อนอาหาร") },
  { value: "pp1h", label: t("หลัง 1 ชม.") },
  { value: "pp2h", label: t("หลัง 2 ชม.") },
];

export function GraphView() {
  use(browser("Readings are loaded in the browser and kept in memory."));
  useRequirePatient();
  const book = useLogbook();
  const now = new Date(useNow(60_000));

  const start = addDays(now, -(RANGE_DAYS - 1));
  const from = toIsoDate(start);
  const to = toIsoDate(now);
  const inRange = book.readings.filter((r) => r.date >= from && r.date <= to);

  const daysRecorded = new Set(inRange.map((r) => r.date)).size;
  const okCount = inRange.filter(
    (r) => glucoseStatus(r.value, book.thresholds[r.testType]) === "ok",
  ).length;
  const okPct = inRange.length ? Math.round((okCount / inRange.length) * 100) : null;

  // Default to the type of the most recent reading.
  const latest = inRange.toSorted((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))[0];
  const [testType, setTestType] = useState<TestType>(latest?.testType ?? "pre");

  const threshold = book.thresholds[testType];
  const points: TrendPoint[] = inRange
    .filter((r) => r.testType === testType)
    .toSorted((a, b) =>
      a.date !== b.date ? (a.date < b.date ? -1 : 1) : MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal),
    )
    .map((r) => ({
      id: r.id,
      date: r.date,
      meal: r.meal,
      value: r.value,
      status: glucoseStatus(r.value, threshold),
    }));

  return (
    <>
      <PageHeader
        title={t("กราฟข้อมูลของฉัน")}
        subtitle={formatDateRange(start, now)}
        backHref="/logbook"
      />

      <div className={cx(CONTENT_WIDTH, "space-y-4 px-4 pt-4 md:space-y-6 md:px-8 md:pt-6")}>
        <ul className="grid grid-cols-3 gap-3 md:gap-4">
          <Stat value={String(daysRecorded)} label={t("วันที่บันทึก")} />
          <Stat value={String(inRange.length)} label={t("ค่าที่บันทึก")} />
          <Stat value={okPct === null ? "–" : `${okPct}%`} label={t("ในเกณฑ์")} tone="ok" />
        </ul>

        <section
          aria-labelledby="trend-title"
          className="rounded-[22px] bg-surface p-4 shadow-card md:rounded-[24px] md:p-6"
        >
          <div className="flex items-baseline justify-between">
            <h2 id="trend-title" className="text-[18px] font-bold text-ink md:text-[20px]">
              Glucose Trend
            </h2>
            <span className="text-[14px] text-muted">mg/dL</span>
          </div>
          <div className="mt-4 md:max-w-[480px]">
            <Segmented label={t("ประเภทการตรวจ")} options={TEST_TYPES} value={testType} onChange={setTestType} />
          </div>

          <div className="mt-5">
            {points.length ? (
              <TrendChart points={points} threshold={threshold} />
            ) : (
              <p className="flex h-[220px] items-center justify-center rounded-2xl bg-tint-1/60 text-[15px] text-muted">
                {t("ยังไม่มีค่าประเภทนี้ในช่วงนี้")}
              </p>
            )}
          </div>

          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-body md:text-[15px]">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-[#12A150]" />
              {t("ในเกณฑ์")}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-[#F08C00]" />
              {t("สูงกว่าเกณฑ์")}
            </li>
            {points.some((p) => p.status === "low") ? (
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-full bg-low" />
                {t("ต่ำกว่าเกณฑ์")}
              </li>
            ) : null}
            <li className="flex items-center gap-2">
              <span className="h-0 w-4 border-t-2 border-dashed border-ok" />
              {t("เป้าหมาย")} {thresholdLabel(threshold)}
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}

function Stat({ value, label, tone }: { value: string; label: string; tone?: "ok" }) {
  return (
    <li
      className={cx(
        "rounded-[20px] p-4 md:p-5",
        tone === "ok" ? "bg-ok-bg text-ok" : "bg-surface text-ink shadow-card",
      )}
    >
      <p className="text-[28px] leading-tight font-bold md:text-[34px]">{value}</p>
      <p className={cx("mt-1 text-[14px] md:text-[15px]", tone === "ok" ? "text-ok" : "text-muted")}>{label}</p>
    </li>
  );
}

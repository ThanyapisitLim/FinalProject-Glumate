"use client";

import { useEffect, useState } from "react";
import { AvgValue } from "@/components/doctor/avg-value";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle, Toggle } from "@/components/doctor/ui";
import type { DoctorPatient } from "@/lib/doctor/data";
import {
  MEALS,
  TEST_TYPES,
  TYPE_LABEL_LONG,
  currentPlan,
  readingStatus,
  statsBetween,
  thresholdText,
  weekStats,
} from "@/lib/doctor/derive";
import { weekdayText } from "@/lib/doctor/dates";
import { addDays, daysBetween, formatDateRange, formatShortDate, fromIsoDate, toIsoDate } from "@/lib/format";
import { glucoseStatus, type GlucoseStatus, type TestType, type Threshold } from "@/lib/glucose";
import { useNow } from "@/lib/use-now";

type View = "day" | "week";
const WEEKS = 8;

export function TrendView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  const now = new Date(useNow(60_000));
  const [view, setView] = useState<View>("day");
  if (!p) return <PatientNotFound />;

  const from = addDays(now, view === "day" ? -6 : -(WEEKS * 7 - 1));
  return (
    <>
      <PageTitle
        title="กราฟแนวโน้มน้ำตาล"
        subtitle={
          view === "day"
            ? `รายวัน · 7 วันล่าสุด (${formatDateRange(from, now)})`
            : `รายสัปดาห์ · ค่าเฉลี่ย ${WEEKS} สัปดาห์ล่าสุด (${formatDateRange(from, now)})`
        }
        action={
          <Toggle
            label="ช่วงเวลา"
            value={view}
            onChange={setView}
            options={[
              { value: "day", label: "รายวัน" },
              { value: "week", label: "รายสัปดาห์" },
            ]}
          />
        }
      />
      <div className="grid gap-6">
        {TEST_TYPES.map((type) => (
          <TypeCard key={type} patient={p} type={type} view={view} now={now} />
        ))}
      </div>
      <ul className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] text-body">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#12A150]" /> ในเกณฑ์
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#F08C00]" /> สูงกว่าเกณฑ์
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-low" /> ต่ำกว่าเกณฑ์
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-5 rounded-sm bg-[#E3F7EC]" /> ช่วงเป้าหมาย
        </li>
      </ul>
    </>
  );
}

function TypeCard({ patient: p, type, view, now }: { patient: DoctorPatient; type: TestType; view: View; now: Date }) {
  const threshold = currentPlan(p, now).thresholds[type];
  const stats =
    view === "day"
      ? weekStats(p, type, now)
      : statsBetween(p, type, toIsoDate(addDays(now, -(WEEKS * 7 - 1))), toIsoDate(now));

  let points: Point[];
  let slots: { top: string; bottom: string }[];
  if (view === "day") {
    const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
    slots = days.map((d, i) => ({
      top: formatShortDate(d),
      bottom: i === 6 ? "วันนี้" : weekdayText(d),
    }));
    points = p.readings
      .filter((r) => r.testType === type && r.date >= toIsoDate(days[0]) && r.date <= toIsoDate(now))
      .map((r) => ({
        // breakfast, lunch and dinner sit left, centre and right of their day
        x: 6 - daysBetween(fromIsoDate(r.date), now) + (MEALS.indexOf(r.meal) - 1) * 0.25,
        value: r.value,
        status: readingStatus(p, r),
        label: `${formatShortDate(fromIsoDate(r.date))} ${r.time} น.`,
      }))
      .toSorted((a, b) => a.x - b.x);
  } else {
    const weeks = Array.from({ length: WEEKS }, (_, i) => {
      const end = addDays(now, -7 * (WEEKS - 1 - i));
      return { start: addDays(end, -6), end };
    });
    slots = weeks.map((w, i) => ({
      top: formatShortDate(w.start),
      bottom: i === WEEKS - 1 ? "สัปดาห์นี้" : `สัปดาห์ ${i - WEEKS + 1}`,
    }));
    points = weeks.flatMap((w, i) => {
      const s = statsBetween(p, type, toIsoDate(w.start), toIsoDate(w.end));
      return s.avg === null
        ? []
        : [
            {
              x: i,
              value: s.avg,
              status: glucoseStatus(s.avg, threshold),
              label: `เฉลี่ย ${formatDateRange(w.start, w.end)}`,
            },
          ];
    });
  }

  return (
    <Card className="p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-ink">{TYPE_LABEL_LONG[type]}</h2>
          <p className="mt-1 text-[15px] text-muted">เป้าหมาย {thresholdText(threshold)} mg/dL</p>
        </div>
        <div className="text-right">
          <p className="text-[14px] text-muted">ค่าเฉลี่ย</p>
          <AvgValue avg={stats.avg} threshold={threshold} count={stats.count} size="md" />
          {stats.inRangePct !== null ? (
            <p className="mt-1 text-[13px] text-muted">ในเกณฑ์ {stats.inRangePct}% ของค่าที่บันทึก</p>
          ) : null}
        </div>
      </div>
      <div className="mt-4">
        <SlotChart points={points} slots={slots} threshold={threshold} />
      </div>
    </Card>
  );
}

type Point = { x: number; value: number; status: GlucoseStatus; label: string };

const DOT: Record<GlucoseStatus, string> = {
  ok: "#12A150",
  high: "#F08C00",
  low: "#1D5BB8",
};
const PAD = { top: 16, right: 24, bottom: 56, left: 52 };
const HEIGHT = 340;

/** Points placed by slot (x = slot index + fraction), with the target band shaded. */
function SlotChart({
  points,
  slots,
  threshold,
}: {
  points: Point[];
  slots: { top: string; bottom: string }[];
  threshold: Threshold;
}) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);

  const yMin = Math.min(60, ...points.map((p) => Math.floor(p.value / 20) * 20));
  const yMax = Math.max(200, ...points.map((p) => Math.ceil((p.value + 10) / 20) * 20));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const colW = plotW / slots.length;
  const x = (v: number) => PAD.left + colW * (v + 0.5);
  const y = (v: number) => PAD.top + plotH * (1 - (v - yMin) / (yMax - yMin));
  const ticks: number[] = [];
  for (let v = Math.ceil(yMin / 40) * 40; v <= yMax; v += 40) ticks.push(v);
  const top = y(threshold.max);
  const bottom = y(threshold.min);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");

  return (
    <div ref={setEl} className="w-full">
      {width > 0 ? (
        <svg width={width} height={HEIGHT} role="img" aria-label={`กราฟ ${points.length} ค่า`} className="block">
          <rect x={PAD.left} y={top} width={plotW} height={bottom - top} fill="#E3F7EC" />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(t)} y2={y(t)} stroke="var(--color-divider)" />
              <text x={PAD.left - 10} y={y(t)} dy="0.35em" textAnchor="end" fontSize={14} fill="var(--color-muted)">
                {t}
              </text>
            </g>
          ))}
          <line
            x1={PAD.left}
            x2={PAD.left + plotW}
            y1={top}
            y2={top}
            stroke="#12A150"
            strokeWidth={2}
            strokeDasharray="7 6"
          />
          <path d={path} fill="none" stroke="#C9A3B4" strokeWidth={2} strokeLinejoin="round" />
          {points.map((p) => (
            <circle
              key={`${p.x}-${p.value}`}
              cx={x(p.x)}
              cy={y(p.value)}
              r={8}
              fill={DOT[p.status]}
              stroke="#fff"
              strokeWidth={2}
            >
              <title>
                {p.label} · {p.value} mg/dL
              </title>
            </circle>
          ))}
          {slots.map((s, i) => (
            <g key={i}>
              <text x={x(i)} y={HEIGHT - 30} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--color-ink)">
                {s.top}
              </text>
              <text x={x(i)} y={HEIGHT - 10} textAnchor="middle" fontSize={13} fill="var(--color-muted)">
                {s.bottom}
              </text>
            </g>
          ))}
        </svg>
      ) : (
        <div style={{ height: HEIGHT }} />
      )}
      {points.length === 0 ? <p className="-mt-48 mb-40 text-center text-[16px] text-muted">ไม่มีค่าในช่วงนี้</p> : null}
    </div>
  );
}

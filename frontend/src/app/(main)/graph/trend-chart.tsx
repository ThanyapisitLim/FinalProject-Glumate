"use client";

import { useEffect, useState } from "react";
import { formatShortDate, fromIsoDate } from "@/lib/format";
import { MEAL_LABEL, type GlucoseStatus, type Meal, type Threshold } from "@/lib/glucose";
import { t } from "@/lib/i18n";

export type TrendPoint = { id: string; date: string; meal: Meal; value: number; status: GlucoseStatus };

// Status colours from the handoff (graph dots): green = in range, orange = high.
const DOT: Record<GlucoseStatus, string> = { ok: "#12A150", high: "#F08C00", low: "#1D5BB8" };
const LINE = "var(--color-pending-line)";
const GRID = "var(--color-divider)";
const AXIS_TEXT = "var(--color-muted)";
const BAND = "#E3F7EC";
const TARGET = "#0B7A4B";

const Y_MIN = 60;
const Y_MAX_DEFAULT = 190;
const PAD = { top: 14, right: 14, bottom: 34, left: 40 };
const MIN_LABEL_GAP = 56;

/**
 * Single-series trend with a target band.
 * Tapping points is intentionally not supported (removed in the design review — handoff §5 page 7).
 */
export function TrendChart({ points, threshold }: { points: TrendPoint[]; threshold: Threshold }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);

  const height = width >= 600 ? 340 : 260;
  const yMax = Math.max(Y_MAX_DEFAULT, Math.ceil((Math.max(...points.map((p) => p.value)) + 10) / 20) * 20);
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + plotH * (1 - (Math.min(Math.max(v, Y_MIN), yMax) - Y_MIN) / (yMax - Y_MIN));
  const step = points.length > 1 ? plotW / (points.length - 1) : 0;
  const x = (i: number) => PAD.left + (points.length > 1 ? i * step : plotW / 2);

  const ticks: number[] = [];
  for (let v = 80; v < yMax; v += 20) ticks.push(v);

  const bandTop = y(threshold.max);
  const bandBottom = y(threshold.min);
  const targetLabel = threshold.maxInclusive
    ? `${t("เป้า")} ${threshold.min}–${threshold.max}`
    : `${t("เป้า")} < ${threshold.max}`;

  // One date label per day (at its first point), skipped when it would crowd the previous one.
  const dateLabels: { x: number; text: string }[] = [];
  points.forEach((p, i) => {
    if (i > 0 && points[i - 1].date === p.date) return;
    const px = x(i);
    const prev = dateLabels.at(-1);
    if (prev && px - prev.x < MIN_LABEL_GAP) return;
    dateLabels.push({ x: px, text: formatShortDate(fromIsoDate(p.date)) });
  });

  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");

  return (
    <div ref={setEl} className="w-full">
      {width > 0 ? (
        <svg
          // A new set of points (another test type or range) draws again.
          key={points.map((p) => p.id).join()}
          width={width}
          height={height}
          role="img"
          aria-label={t("กราฟค่าน้ำตาล {n} ค่า {target} mg/dL", { n: points.length, target: targetLabel })}
          className="block overflow-visible"
        >
          {/* target band + gridlines */}
          <rect x={PAD.left} y={bandTop} width={plotW} height={bandBottom - bandTop} fill={BAND} />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} dy="0.35em" textAnchor="end" fontSize={12} fill={AXIS_TEXT}>
                {t}
              </text>
            </g>
          ))}

          {/* threshold line (its value is named in the legend below the chart) */}
          <line
            x1={PAD.left}
            x2={PAD.left + plotW}
            y1={bandTop}
            y2={bandTop}
            stroke={TARGET}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />

          {/* series */}
          {/* The line draws from left to right, then each dot pops in along it. */}
          <path
            d={path}
            fill="none"
            stroke={LINE}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            className="animate-draw"
          />
          {points.map((p, i) => (
            <circle
              key={p.id}
              cx={x(i)}
              cy={y(p.value)}
              r={width >= 600 ? 7 : 6}
              fill={DOT[p.status]}
              stroke="#fff"
              strokeWidth={2}
              className="animate-pop"
              style={{
                transformBox: "fill-box",
                transformOrigin: "center",
                animationDelay: `${150 + (points.length > 1 ? (i / (points.length - 1)) * 650 : 0)}ms`,
              }}
            />
          ))}

          {dateLabels.map((l) => (
            <text key={l.x} x={l.x} y={height - 10} textAnchor="middle" fontSize={12} fill={AXIS_TEXT}>
              {l.text}
            </text>
          ))}
        </svg>
      ) : (
        <div style={{ height: 260 }} />
      )}

      {/* Screen-reader alternative to the chart */}
      <table className="sr-only">
        <caption>{t("ค่าน้ำตาลในกราฟ")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("วันที่")}</th>
            <th scope="col">{t("มื้อ")}</th>
            <th scope="col">{t("ค่า (mg/dL)")}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.id}>
              <td>{formatShortDate(fromIsoDate(p.date))}</td>
              <td>{MEAL_LABEL[p.meal]}</td>
              <td>
                {p.value} {p.status === "ok" ? t("ในเกณฑ์") : p.status === "high" ? t("สูงกว่าเกณฑ์") : t("ต่ำกว่าเกณฑ์")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

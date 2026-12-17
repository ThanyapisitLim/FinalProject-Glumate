"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { ChartIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import {
  addDays,
  cx,
  daysBetween,
  formatDateRange,
  formatMonthShort,
  fromIsoDate,
  toIsoDate,
} from "@/lib/format";
import {
  MEALS,
  MEAL_LABEL,
  TEST_TYPE_LABEL,
  type TestType,
  type Threshold,
} from "@/lib/glucose";
import { useJustSaved } from "@/lib/flash";
import { useLogbook } from "@/lib/logbook";
import { planStart, slotState, type SlotState } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

/** Days per page, counted from the first day of the test plan: 5 full rotations. */
const PAGE_DAYS = 15;
const WIDTH = "max-w-[760px]";

/** Column headings copied from the paper logbook the patients already use. */
const GROUPS: { type: TestType; lines: string[]; head: string }[] = [
  { type: "pre", lines: [t("ก่อนรับประทานอาหาร")], head: "bg-pre-bg/70 text-pre" },
  {
    type: "pp1h",
    lines: [t("หลังรับประทานอาหาร"), t("1 ชั่วโมง")],
    head: "bg-pp1-bg/70 text-pp1",
  },
  {
    type: "pp2h",
    lines: [t("หลังรับประทานอาหาร"), t("2 ชั่วโมง")],
    head: "bg-pp2-bg/70 text-pp2",
  },
];

function rangeText(limit: Threshold) {
  return limit.maxInclusive
    ? t("({range} มก./ดล.)", { range: `${limit.min}–${limit.max}` })
    : t("(น้อยกว่า {max} มก./ดล.)", { max: limit.max });
}

/** "8 พ.ค." like the handwritten date column */
const dateLabel = (d: Date) => `${d.getDate()} ${formatMonthShort(d)}`;

// Ruled-grid cell borders (separate borders so the sticky date column keeps its line while scrolling)
const RULE = "border-b border-r border-line";

export function LogbookView() {
  use(browser("Readings are loaded in the browser and kept in memory."));
  useRequirePatient();
  const book = useLogbook();
  const now = new Date(useNow(60_000));
  const [chosenPage, setPage] = useState<number | null>(null); // null = the page with today

  const todayIso = toIsoDate(now);
  // Page 0 starts on the plan's first day (the day after diagnosis), like the paper logbook.
  const dayOne = fromIsoDate(planStart(book) ?? todayIso);
  const currentPage = Math.max(0, Math.floor(daysBetween(dayOne, now) / PAGE_DAYS));
  const page = chosenPage ?? currentPage;
  const start = addDays(dayOne, page * PAGE_DAYS);
  const end = addDays(start, PAGE_DAYS - 1);
  // Oldest at the top, newest at the bottom — same as writing in the paper logbook.
  const rows = Array.from({ length: PAGE_DAYS }, (_, i) => addDays(start, i));
  // Back to the plan's first day, or the oldest reading if it is earlier.
  const firstDay = [planStart(book), ...book.readings.map((r) => r.date)]
    .filter((d) => d !== null)
    .reduce((a, b) => (a < b ? a : b), todayIso);
  const hasOlder = toIsoDate(start) > firstDay;

  // Bring today into view when opening the current page.
  useEffect(() => {
    if (page === currentPage)
      document
        .getElementById("logbook-today")
        ?.scrollIntoView({ block: "nearest" });
  }, [page, currentPage]);

  return (
    <>
      <PageHeader
        title={t("บันทึกระดับน้ำตาล")}
        width={WIDTH}
        action={
          <Link
            href="/graph"
            aria-label={t("กราฟ")}
            title={t("กราฟ")}
            className="grid size-[46px] shrink-0 place-items-center rounded-full bg-tint-3 text-accent shadow-card transition hover:bg-primary-surface active:scale-90 md:size-[52px]"
          >
            <ChartIcon size={22} />
          </Link>
        }
      >
        <div className="mt-4 flex h-12 items-center justify-between rounded-2xl bg-tint-3 px-1 md:h-14">
          <button
            type="button"
            onClick={() => setPage(page - 1)}
            disabled={!hasOlder}
            aria-label={t("ช่วงก่อนหน้า")}
            className="grid size-11 place-items-center rounded-xl text-ink transition hover:bg-white/60 disabled:text-muted/40 disabled:hover:bg-transparent"
          >
            <ChevronLeftIcon size={22} strokeWidth={2.2} />
          </button>
          <span
            className="text-[15px] font-bold whitespace-nowrap text-ink min-[360px]:text-[17px] md:text-[18px]"
            aria-live="polite"
          >
            {formatDateRange(start, end)}
          </span>
          <button
            type="button"
            onClick={() => setPage(page + 1 === currentPage ? null : page + 1)}
            disabled={page >= currentPage}
            aria-label={t("ช่วงถัดไป")}
            className="grid size-11 place-items-center rounded-xl text-ink transition hover:bg-white/60 disabled:text-muted/40 disabled:hover:bg-transparent"
          >
            <ChevronRightIcon size={22} strokeWidth={2.2} />
          </button>
        </div>
      </PageHeader>

      <div className={cx("mx-auto w-full px-4 pt-4 md:px-8 md:pt-6", WIDTH)}>
        <Legend />

        <div className="relative mt-3 overflow-x-auto rounded-[18px] border border-line bg-surface shadow-card">
          <table className="w-full min-w-[530px] border-separate border-spacing-0 text-center">
            <caption className="sr-only">
              {t("ระดับน้ำตาลในเลือด")} {formatDateRange(start, end)}{" "}
              {t("แถวคือวันที่ (เก่าอยู่บน ล่าสุดอยู่ล่าง) คอลัมน์คือประเภทการตรวจและมื้ออาหาร")}
            </caption>
            <thead>
              <tr>
                <th
                  rowSpan={3}
                  scope="col"
                  className={cx(
                    RULE,
                    "sticky left-0 z-[2] w-[68px] bg-surface px-1 text-[14px] font-semibold text-ink md:w-[80px]",
                  )}
                >
                  {t("วันที่")}
                </th>
                <th
                  colSpan={9}
                  scope="colgroup"
                  className="border-b border-line py-1.5 text-[14px] font-semibold text-ink"
                >
                  {t("ระดับน้ำตาลในเลือด")}
                </th>
              </tr>
              <tr>
                {GROUPS.map((g, i) => (
                  <th
                    key={g.type}
                    colSpan={3}
                    scope="colgroup"
                    className={cx(
                      "border-b border-line px-1 py-1.5 align-top text-[12px] leading-snug md:text-[13px]",
                      i < GROUPS.length - 1 && "border-r",
                      g.head,
                    )}
                  >
                    {g.lines.map((l) => (
                      <span key={l} className="block font-bold">
                        {l}
                      </span>
                    ))}
                    <span className="block font-normal">
                      {rangeText(book.thresholds[g.type])}
                    </span>
                  </th>
                ))}
              </tr>
              <tr>
                {GROUPS.flatMap((g, gi) =>
                  MEALS.map((meal, mi) => (
                    <th
                      key={`${g.type}-${meal}`}
                      scope="col"
                      className={cx(
                        "border-b border-line py-1.5 text-[12px] font-normal text-body md:text-[13px]",
                        !(
                          gi === GROUPS.length - 1 && mi === MEALS.length - 1
                        ) && "border-r",
                      )}
                    >
                      {MEAL_LABEL[meal]}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((day, ri) => {
                const date = toIsoDate(day);
                const isToday = date === todayIso;
                const last = ri === rows.length - 1;
                return (
                  <tr
                    key={date}
                    id={isToday ? "logbook-today" : undefined}
                    className="scroll-mb-[140px]"
                  >
                    <th
                      scope="row"
                      className={cx(
                        "sticky left-0 z-[1] border-r border-line bg-surface p-1",
                        !last && "border-b",
                      )}
                    >
                      <span
                        className={cx(
                          "flex h-[44px] flex-col items-center justify-center rounded-[10px] text-[14px] leading-tight whitespace-nowrap md:h-[48px] md:text-[15px]",
                          isToday
                            ? "bg-primary font-bold text-on-primary"
                            : "font-semibold text-ink",
                        )}
                      >
                        {dateLabel(day)}
                        {isToday ? (
                          <span className="text-[11px] font-semibold">{t("วันนี้")}</span>
                        ) : null}
                      </span>
                    </th>
                    {GROUPS.flatMap((g, gi) =>
                      MEALS.map((meal, mi) => {
                        const state = slotState(book, { date, meal, testType: g.type, now });
                        return (
                          <td
                            key={`${g.type}-${meal}`}
                            className={cx(
                              "h-[52px] min-w-[50px] border-line p-[3px] md:h-[56px]",
                              !last && "border-b",
                              !(
                                gi === GROUPS.length - 1 &&
                                mi === MEALS.length - 1
                              ) && "border-r",
                            )}
                          >
                            <Cell
                              state={state}
                              future={date > todayIso}
                              href={`/record?date=${date}&meal=${meal}&type=${g.type}`}
                              label={`${dateLabel(day)} ${TEST_TYPE_LABEL[g.type]} ${t("มื้อ{meal}", { meal: MEAL_LABEL[meal] })}`}
                            />
                          </td>
                        );
                      }),
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 px-1 text-center text-[13px] text-muted md:text-[14px]">
          {t("*หลังอาหารเริ่มนับเวลาเมื่อรับประทานอาหารคำแรก")}
        </p>
      </div>
    </>
  );
}

function Legend() {
  const item = "flex items-center gap-1.5 text-[14px] text-body md:text-[15px]";
  const swatch = "size-[18px] rounded-[6px]";
  return (
    <ul className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 md:justify-start md:gap-x-7">
      <li className={item}>
        <span className={cx(swatch, "border-[1.5px] border-ok/30 bg-ok-bg")} />
        {t("ในเกณฑ์")}
      </li>
      <li className={item}>
        <span
          className={cx(swatch, "border-[1.5px] border-high/30 bg-high-bg")}
        />
        {t("สูง ↑")}
      </li>
      <li className={item}>
        <span
          className={cx(swatch, "border-[1.5px] border-low/30 bg-low-bg")}
        />
        {t("ต่ำ ↓")}
      </li>
      <li className={item}>
        <span
          className={cx(swatch, "border-[2.5px] border-missed bg-surface")}
        />
        {t("ลืมกรอก")}
      </li>
    </ul>
  );
}

const CELL_STATUS = {
  ok: { box: "bg-ok-bg text-ok", mark: "", text: t("อยู่ในเกณฑ์") },
  high: { box: "bg-high-bg text-high", mark: "↑", text: t("สูงกว่าเกณฑ์") },
  low: { box: "bg-low-bg text-low", mark: "↓", text: t("ต่ำกว่าเกณฑ์") },
} as const;

function Cell({
  state,
  future,
  href,
  label,
}: {
  state: SlotState;
  future: boolean;
  href: string;
  label: string;
}) {
  // Lights up once right after this value was saved.
  const justSaved = useJustSaved(state.kind === "reading" ? state.reading.id : undefined);
  // Not part of that day's plan: left blank, like the paper.
  if (state.kind === "none")
    return <span className="sr-only">{label} {t("ไม่ต้องตรวจ")}</span>;

  const base =
    "flex size-full items-center justify-center rounded-[8px] transition hover:brightness-[0.97] focus-visible:ring-[3px] focus-visible:ring-accent/40 focus-visible:outline-none";

  if (state.kind === "reading") {
    const s = CELL_STATUS[state.status];
    return (
      <Link
        href={href}
        aria-label={`${label} ${state.reading.value} ${s.text}`}
        className={cx(base, s.box, justSaved && "relative z-[1] animate-glow")}
      >
        <span className="text-[17px] font-bold md:text-[18px]">
          {state.reading.value}
          {s.mark ? (
            <span className="text-[12px] md:text-[13px]">{s.mark}</span>
          ) : null}
        </span>
      </Link>
    );
  }
  if (state.kind === "missed") {
    return (
      <Link
        href={href}
        aria-label={`${label} ${t("ลืมกรอก")}`}
        className={cx(
          base,
          "border-[2.5px] border-missed bg-surface text-[20px] font-bold text-missed",
        )}
      >
        !
      </Link>
    );
  }
  if (state.kind === "open") {
    return (
      <Link
        href={href}
        aria-label={`${label} ${t("ยังไม่ได้กรอก")}`}
        className={cx(base, "border-[1.5px] border-dashed border-pending-line bg-surface text-[16px] text-muted")}
      >
        +
      </Link>
    );
  }
  // Not tappable: a value can't be recorded ahead of time.
  if (future) {
    return (
      <span
        className={cx(base, "pointer-events-none text-[12px] text-muted/70 md:text-[13px]")}
      >
        <span className="sr-only">{label} {t("ตรวจเวลา")} </span>
        {state.time}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={`${label} ${state.kind === "due" ? t("ถึงเวลาตรวจ") : `${t("ตรวจเวลา")} ${state.time}`}`}
      className={cx(
        base,
        "border-[1.5px] border-dashed bg-surface text-[12px] font-semibold md:text-[13px]",
        state.kind === "due"
          ? "border-accent text-accent"
          : "border-pending-line text-muted",
      )}
    >
      {state.time}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { Fragment, use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { CheckIcon, ChevronLeftIcon, DropIcon, PlusIcon, SyringeIcon } from "@/components/icons";
import { primaryButtonClass } from "@/components/ui";
import { useAccount } from "@/lib/auth";
import { markChatRead, refreshChat, useChat, type Doctor } from "@/lib/chat";
import type { ChatMessage } from "@/lib/db";
import {
  cx,
  formatDayLabel,
  formatTime,
  startOfDay,
  toIsoDate,
} from "@/lib/format";
import {
  MEALS,
  MEAL_LABEL,
  TEST_TYPE_LABEL,
  type Meal,
  type TestType,
} from "@/lib/glucose";
import {
  dueAt,
  scheduledTestType,
  slotState,
  type SlotState,
} from "@/lib/schedule";
import { useLogbook } from "@/lib/logbook";
import { usePrescriptions } from "@/lib/prescriptions";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

/** How often an open chat checks for the doctor's reply. */
const REFRESH_MS = 30_000;
const WIDTH = "mx-auto w-full max-w-[720px]";

type Reminder = {
  kind: "reminder";
  id: string;
  at: string;
  date: string;
  meal: Meal;
  testType: TestType;
  steps: { meal: Meal; state: SlotState }[];
};
type TimelineItem = ChatMessage | Reminder;

export function ChatView() {
  use(browser("The chat is loaded in the browser and kept in memory."));
  useRequirePatient();
  const demo = useAccount()?.demo;
  const book = useLogbook();
  const prescriptions = usePrescriptions();
  const chat = useChat();
  const now = new Date(useNow(30_000));

  // Live "time to check" card for today's slot that is due or forgotten.
  const today = toIsoDate(now);
  const type = scheduledTestType(today, book);
  const steps = type
    ? MEALS.map((meal) => ({ meal, state: slotState(book, { date: today, meal, testType: type, now }) }))
    : [];
  const current = steps.find(
    (s) => s.state.kind === "missed" || s.state.kind === "due",
  );

  // Demo chat: hide its "ปรับยา" card when that order isn't one of this patient's.
  const items: TimelineItem[] = demo
    ? chat.messages.filter(
        (m) => m.sender !== "system" || prescriptions.some((rx) => rx.id === m.prescriptionId),
      )
    : [...chat.messages];
  if (type && current) {
    items.push({
      kind: "reminder",
      id: `reminder-${today}-${current.meal}`,
      at: dueAt(today, current.meal, type).toISOString(),
      date: today,
      meal: current.meal,
      testType: type,
      steps,
    });
  }
  items.sort((a, b) => (a.at < b.at ? -1 : 1));
  // Show a date pill before the first item of each day.
  const rows = items.map((item, i) => ({
    item,
    dayPill:
      i === 0 ||
      toIsoDate(new Date(items[i - 1].at)) !== toIsoDate(new Date(item.at))
        ? formatDayLabel(startOfDay(new Date(item.at)), now)
        : null,
  }));

  // Screens stay mounted while hidden, but effects only run while the chat is on screen.
  useEffect(() => {
    if (chat.unread) markChatRead(demo);
  }, [chat.unread, demo]);

  // useChat() refreshes when the chat opens; keep checking while it stays open.
  useEffect(() => {
    if (demo) return;
    const timer = setInterval(refreshChat, REFRESH_MS);
    return () => clearInterval(timer);
  }, [demo]);

  // Keep the newest message in view when the list grows.
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [items.length]);

  return (
    <>
      <header className="sticky top-0 z-10 border-b land:static border-divider bg-surface px-4 pt-[calc(14px+env(safe-area-inset-top))] pb-3 md:px-8 md:pt-[calc(22px+env(safe-area-inset-top))] md:pb-4">
        <div className={cx(WIDTH, "flex items-center gap-3")}>
          <Link
            href="/settings"
            aria-label={t("กลับไปหน้าตั้งค่า")}
            className="-mr-2 -ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-tint-1"
          >
            <ChevronLeftIcon size={24} strokeWidth={2.2} />
          </Link>
          <DoctorAvatar doctor={chat.doctor} size="lg" />
          <div>
            <h1 className="text-[19px] font-bold text-ink md:text-[21px]">
              {chat.doctor.name || t("คุณหมอ")}
            </h1>
            <p className="text-[14px] text-muted">{t("ตอบในเวลาทำการ")}</p>
          </div>
        </div>
      </header>

      <ol
        className={cx(WIDTH, "space-y-4 px-3 pt-4 pb-24 md:px-8 md:pt-6")}
        aria-label={t("บทสนทนา")}
      >
        {rows.length === 0 ? (
          <li className="px-4 pt-10 text-center text-[16px] text-muted">
            {t("ยังไม่มีข้อความ กดปุ่ม + เพื่อเขียนถึงคุณหมอ")}
          </li>
        ) : null}
        {rows.map(({ item, dayPill }) => (
          <Fragment key={item.id}>
            {dayPill ? (
              <li className="flex justify-center pt-1">
                <span className="rounded-full bg-tint-3 px-4 py-1 text-[14px] text-muted">
                  {dayPill}
                </span>
              </li>
            ) : null}
            <li>{renderItem(item, chat.doctor)}</li>
          </Fragment>
        ))}
      </ol>

      <Link
        href="/chat/new"
        aria-label={t("เขียนข้อความถึงคุณหมอ")}
        className="fixed bottom-[calc(94px+env(safe-area-inset-bottom))] left-1/2 z-20 grid size-16 -translate-x-1/2 place-items-center rounded-full bg-primary text-on-primary shadow-[0_8px_24px_rgba(184,69,111,0.35)] transition hover:bg-primary-hover focus-visible:ring-[3px] focus-visible:ring-accent/40 focus-visible:outline-none md:bottom-[calc(112px+env(safe-area-inset-bottom))] lg:bottom-8 lg:left-[calc(50%+124px)] land:bottom-4 land:left-[calc(50%+42px)] land:size-14"
      >
        <PlusIcon size={30} strokeWidth={2.2} />
      </Link>
    </>
  );
}

function renderItem(item: TimelineItem, doctor: Doctor) {
  const time = formatTime(new Date(item.at));

  if ("kind" in item && item.kind === "reminder") {
    return (
      <SystemRow icon={<DropIcon size={18} />} time={time}>
        <p className="text-[14px] font-bold text-accent">{t("ถึงเวลาตรวจน้ำตาล")}</p>
        <Stepper steps={item.steps} current={item.meal} />
        <p className="mt-4 text-[18px] font-bold text-ink">
          {TEST_TYPE_LABEL[item.testType]} {t("มื้อ{meal}", { meal: MEAL_LABEL[item.meal] })}
        </p>
        <Link
          href={`/record?date=${item.date}&meal=${item.meal}&type=${item.testType}`}
          className={cx(primaryButtonClass, "mt-3 h-12 text-[16px]")}
        >
          {t("บันทึกค่า")}
        </Link>
      </SystemRow>
    );
  }

  if (item.sender === "system") {
    return (
      <SystemRow icon={<SyringeIcon size={18} />} time={time}>
        <p className="text-[14px] font-bold text-accent">{t("ปรับยา")}</p>
        <p className="mt-2 text-[18px] font-bold text-ink">{item.title}</p>
        <p className="mt-1 text-[28px] leading-tight font-bold text-accent">
          {item.dose} {t("ยูนิต")}
        </p>
        {item.more ? (
          <p className="mt-1 text-[14px] text-muted">{t("และยาอีก {n} รายการ", { n: item.more })}</p>
        ) : null}
        <Link
          href={`/meds/${item.prescriptionId}`}
          className={cx(primaryButtonClass, "mt-4 h-12 text-[16px]")}
        >
          {t("ดูรายละเอียด")}
        </Link>
      </SystemRow>
    );
  }

  if (item.sender === "doctor") {
    return (
      <div className="flex items-end gap-2 pr-2 min-[360px]:pr-6">
        <DoctorAvatar doctor={doctor} />
        <div className="max-w-[78%] min-w-0 rounded-[20px] rounded-bl-md bg-surface px-4 py-3 text-[16px] whitespace-pre-line text-body shadow-card md:max-w-[70%]">
          {item.body}
        </div>
        <time className="shrink-0 pb-1 text-[12px] text-muted">{time}</time>
      </div>
    );
  }

  const photoCount = item.photos.length || item.photoCount || 0;
  return (
    <div className="flex items-end justify-end gap-2 pl-2 min-[360px]:pl-6">
      <span className="flex shrink-0 flex-col items-end pb-1 text-[12px] text-muted">
        {item.readAt ? <span>{t("อ่านแล้ว")}</span> : null}
        <time>{time}</time>
      </span>
      <div className="max-w-[82%] min-w-0 rounded-[20px] rounded-br-md bg-primary-surface px-4 py-3 md:max-w-[70%]">
        {item.subject ? (
          <p className="text-[16px] font-bold text-ink">{item.subject}</p>
        ) : null}
        {item.body ? (
          <p className="mt-1 text-[15px] whitespace-pre-line text-body">
            {item.body}
          </p>
        ) : null}
        {item.photos.length ? (
          <ul className="mt-2.5 grid grid-cols-2 gap-1.5">
            {item.photos.map((src, i) => (
              <li
                key={i}
                className="aspect-square overflow-hidden rounded-[12px] bg-white/50"
              >
                {/* Sent photos open full size; demo photos are data URLs, which can't open in a tab. */}
                <a
                  href={src.startsWith("/api/") ? src : undefined}
                  target="_blank"
                  rel="noopener"
                  className="block size-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- private photo behind the session cookie */}
                  <img
                    src={src}
                    alt={t("รูปที่ {n}", { n: i + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        ) : photoCount ? (
          <p className="mt-2.5">
            <span className="inline-block rounded-[10px] bg-white/55 px-3 py-1.5 text-[14px] text-body">
              {t("รูป {n}", { n: photoCount })}
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}

function SystemRow({
  icon,
  time,
  children,
}: {
  icon: ReactNode;
  time: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-end gap-2 pr-2 min-[360px]:pr-6">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint-3 text-accent">
        {icon}
      </span>
      <div className="w-full max-w-[300px] min-w-0 rounded-[22px] bg-surface p-4 shadow-card md:max-w-[340px] md:p-5">
        {children}
      </div>
      <time className="shrink-0 pb-1 text-[12px] text-muted">{time}</time>
    </div>
  );
}

function DoctorAvatar({ doctor, size = "sm" }: { doctor: Doctor; size?: "sm" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-low-bg font-bold text-low",
        size === "lg" ? "size-11 text-[15px]" : "size-8 text-[12px]",
      )}
    >
      {doctor.initials}
    </span>
  );
}

function Stepper({
  steps,
  current,
}: {
  steps: { meal: Meal; state: SlotState }[];
  current: Meal;
}) {
  return (
    <ol className="mt-4 flex items-start">
      {steps.map((s, i) => {
        const done = s.state.kind === "reading";
        const isCurrent = s.meal === current;
        return (
          <li
            key={s.meal}
            className={cx("flex items-start", i < steps.length - 1 && "flex-1")}
          >
            <div className="flex w-14 flex-col items-center gap-1">
              <span
                className={cx(
                  "grid size-9 place-items-center rounded-full text-[15px] font-bold",
                  done && "bg-[#12A150] text-white",
                  !done && isCurrent && "border-2 border-accent text-accent",
                  !done && !isCurrent && "border-2 border-line text-muted",
                )}
              >
                {done ? <CheckIcon size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cx(
                  "text-[13px]",
                  isCurrent ? "font-bold text-accent" : "text-muted",
                )}
              >
                {MEAL_LABEL[s.meal]}
              </span>
            </div>
            {i < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className={cx(
                  "mt-[17px] h-0 flex-1 border-t-2 border-dashed",
                  done ? "border-accent" : "border-line",
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

"use client";

import Link from "next/link";
import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import {
  AlertIcon,
  ChatIcon,
  PlusIcon,
  SyringeIcon,
  UserIcon,
} from "@/components/icons";
import { CONTENT_WIDTH, primaryButtonClass } from "@/components/ui";
import { useJustSaved } from "@/lib/flash";
import { useChat } from "@/lib/chat";
import {
  addDays,
  cx,
  formatDayLabel,
  formatRelative,
  formatShortDate,
  fromIsoDate,
  toIsoDate,
} from "@/lib/format";
import {
  MEALS,
  MEAL_LABEL,
  TEST_TYPE_LABEL,
  type GlucoseStatus,
  type Meal,
  type TestType,
} from "@/lib/glucose";
import { useLogbook } from "@/lib/logbook";
import { usePrescriptions } from "@/lib/prescriptions";
import {
  dueTime,
  planStart,
  recordOpensAt,
  scheduledTestType,
  slotState,
  tooEarlyToRecord,
  type SlotState,
} from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { useMedsSeen } from "@/lib/use-storage";
import { t } from "@/lib/i18n";

/** How far back to look for forgotten entries, and how many to list. */
const MISSED_LOOKBACK_DAYS = 7;
const MISSED_MAX_ROWS = 5;

export function HomeView() {
  use(
    browser(
      "Session, readings and today's plan depend on this device's storage and clock.",
    ),
  );

  const { id, patient } = useRequirePatient();
  const book = useLogbook();
  const prescriptions = usePrescriptions();
  const chat = useChat();
  const medsSeen = useMedsSeen();
  const now = new Date(useNow(30_000));

  const today = toIsoDate(now);
  // null until the plan starts (the day after diagnosis)
  const testType = scheduledTestType(today, book);
  const start = planStart(book);
  const slots = testType
    ? MEALS.map((meal) => ({ meal, state: slotState(book, { date: today, meal, testType, now }) }))
    : [];
  // Next meal to log: anything forgotten first, then what's due now, then the next upcoming one.
  const next =
    slots.find((s) => s.state.kind === "missed") ??
    slots.find((s) => s.state.kind === "due") ??
    slots.find((s) => s.state.kind === "pending") ??
    slots.find((s) => s.state.kind === "open");
  // Too early for the next one (e.g. after midnight): say when, instead of a button to a slot that isn't open.
  const nextTooEarly = !!next && !!testType && next.state.kind === "pending" && tooEarlyToRecord(next.meal, testType, now);

  // Forgotten entries, newest first: today's latest meal first, then earlier days.
  const missed: { date: string; meal: Meal; testType: TestType }[] = [];
  for (
    let back = 0;
    back <= MISSED_LOOKBACK_DAYS && missed.length < MISSED_MAX_ROWS;
    back++
  ) {
    const date = toIsoDate(addDays(now, -back));
    const type = scheduledTestType(date, book);
    if (!type) break;
    for (const meal of [...MEALS].reverse()) {
      const state = slotState(book, { date, meal, testType: type, now });
      if (state.kind === "missed") missed.push({ date, meal, testType: type });
    }
  }

  const lastDoctorMsg = chat.messages.findLast((m) => m.sender === "doctor");
  const latestRx = prescriptions[0];
  const notifications: NotifItem[] = [];
  if (lastDoctorMsg) {
    notifications.push({
      id: lastDoctorMsg.id,
      icon: <ChatIcon size={22} />,
      tile: "bg-low-bg text-low",
      title: t("คุณหมอตอบกลับแล้ว"),
      subtitle: formatRelative(new Date(lastDoctorMsg.at), now),
      href: "/chat",
      unread: chat.unread,
    });
  }
  if (latestRx) {
    notifications.push({
      id: latestRx.id,
      icon: <SyringeIcon size={22} />,
      tile: "bg-notice-bg text-notice",
      title: t("คำสั่งยาใหม่จากคุณหมอ"),
      subtitle: formatShortDate(latestRx.prescribedAt),
      href: `/meds/${latestRx.id}`,
      unread: medsSeen?.patientId !== id || new Date(medsSeen.at) < latestRx.createdAt,
    });
  }
  for (const m of missed.slice(0, MISSED_MAX_ROWS)) {
    const date = new Date(`${m.date}T00:00`);
    notifications.push({
      id: `missed-${m.date}-${m.meal}`,
      icon: <AlertIcon size={22} />,
      tile: "bg-missed-bg text-missed",
      title: t("ลืมกรอกค่ามื้อ{meal}", { meal: MEAL_LABEL[m.meal] }),
      subtitle: `${formatDayLabel(date, now)} · ${t("{time} น.", { time: dueTime(m.meal, m.testType) })}`,
      href: `/record?date=${m.date}&meal=${m.meal}&type=${m.testType}`,
      unread: false,
    });
  }

  return (
    <>
      <header className="rounded-b-[28px] bg-primary-surface pt-[calc(28px+env(safe-area-inset-top))] pb-[78px] md:rounded-b-[36px] md:pt-[calc(40px+env(safe-area-inset-top))] md:pb-[100px]">
        <div
          className={cx(
            CONTENT_WIDTH,
            "flex items-center justify-between gap-3 px-5 md:px-8",
          )}
        >
          <h1 className="min-w-0 truncate text-[24px] font-bold text-on-primary md:text-[30px]">
            {patient.firstName ? t("สวัสดี คุณ{name}", { name: patient.firstName }) : t("สวัสดีค่ะ")}
          </h1>
          {/* With the sidebar, "ตั้งค่า" is always in view and has this link */}
          <Link
            href="/register"
            aria-label={t("ข้อมูลผู้ป่วย")}
            className="grid size-[46px] shrink-0 place-items-center rounded-full bg-surface text-accent shadow-card transition hover:text-accent-hover md:size-[52px] lg:hidden"
          >
            <UserIcon size={22} />
          </Link>
        </div>
      </header>

      <div
        className={cx(
          CONTENT_WIDTH,
          "relative -mt-[50px] grid grid-cols-[minmax(0,1fr)] gap-7 px-4 md:-mt-[68px] md:gap-8 md:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-6",
        )}
      >
        <section
          aria-labelledby="today-title"
          className="animate-rise rounded-[22px] bg-surface p-4 shadow-card md:rounded-[24px] md:p-6"
        >
          <h2
            id="today-title"
            className="text-[17px] font-bold text-ink md:text-[20px]"
          >
            {t("วันนี้")}{testType ? ` · ${TEST_TYPE_LABEL[testType]}` : ""}
          </h2>

          <ul className="mt-4 grid grid-cols-3 gap-2.5 md:mt-5 md:gap-4">
            {slots.map((s, i) => (
              // The three meals pop in one after another.
              <li key={s.meal} className="animate-pop" style={{ animationDelay: `${120 + i * 70}ms` }}>
                <Link
                  href={`/record?date=${today}&meal=${s.meal}&type=${testType}`}
                  className="block rounded-2xl focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none md:rounded-[20px]"
                >
                  <SlotTile meal={s.meal} state={s.state} />
                </Link>
              </li>
            ))}
          </ul>

          {!testType ? (
            <p className="mt-4 rounded-[14px] bg-tint-1 px-4 py-5 text-center text-[16px] text-body">
              {start ? t("เริ่มตรวจวันที่ {date}", { date: formatShortDate(fromIsoDate(start)) }) : t("ยังไม่มีแผนการตรวจ")}
            </p>
          ) : next && nextTooEarly ? (
            <p className="mt-4 rounded-[14px] bg-tint-1 px-4 py-3.5 text-center text-[16px] text-body md:mt-5">
              <span className="font-bold text-ink">
                {t("ตรวจครั้งถัดไป มื้อ{meal} {time} น.", { meal: MEAL_LABEL[next.meal], time: dueTime(next.meal, testType) })}
              </span>
              <span className="block text-[14px] text-muted">
                {t("บันทึกได้ตั้งแต่ {from} น.", { from: recordOpensAt(next.meal, testType) })}
              </span>
            </p>
          ) : next ? (
            <Link
              href={`/record?date=${today}&meal=${next.meal}&type=${testType}`}
              className={`${primaryButtonClass} mt-4 h-[52px] md:mt-5 md:h-[58px] md:text-[18px]`}
            >
              <PlusIcon size={22} strokeWidth={2} />
              {t("บันทึกค่า{meal}", { meal: MEAL_LABEL[next.meal] })}
            </Link>
          ) : (
            <p className="mt-4 flex h-[52px] items-center justify-center rounded-[14px] bg-ok-bg text-[16px] font-semibold text-ok md:mt-5 md:h-[58px]">
              {t("✓ บันทึกครบทุกมื้อแล้ว")}
            </p>
          )}
        </section>

        {/* Phones / iPad portrait: heading above a card. iPad landscape: heading inside the card, beside "today". */}
        <section
          aria-labelledby="notif-title"
          className="animate-rise lg:overflow-hidden lg:rounded-[24px] lg:bg-surface lg:shadow-card"
          style={{ animationDelay: "160ms" }}
        >
          <h2
            id="notif-title"
            className="px-1 text-[19px] font-bold text-ink md:text-[21px] lg:px-6 lg:pt-6 lg:text-[20px]"
          >
            {t("การแจ้งเตือน")}
          </h2>
          <ul className="mt-3 divide-y divide-divider overflow-hidden rounded-[22px] bg-surface shadow-card md:rounded-[24px] lg:mt-2 lg:rounded-none lg:shadow-none">
            {notifications.map((n, i) => (
              <li key={n.id} className="animate-rise" style={{ animationDelay: `${220 + Math.min(i, 5) * 60}ms` }}>
                <NotificationRow n={n} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

const READING_STYLE: Record<
  GlucoseStatus,
  { box: string; mark: string; text: string }
> = {
  ok: { box: "bg-ok-bg text-ok", mark: "", text: t("อยู่ในเกณฑ์") },
  high: { box: "bg-high-bg text-high", mark: "↑", text: t("สูงกว่าเกณฑ์") },
  low: { box: "bg-low-bg text-low", mark: "↓", text: t("ต่ำกว่าเกณฑ์") },
};

function SlotTile({ meal, state }: { meal: Meal; state: SlotState }) {
  const label = MEAL_LABEL[meal];
  // Lights up once right after this value was saved.
  const justSaved = useJustSaved(state.kind === "reading" ? state.reading.id : undefined);
  const base =
    "flex h-[88px] flex-col items-center justify-center gap-0.5 rounded-2xl transition hover:brightness-[0.98] md:h-[116px] md:gap-1 md:rounded-[20px]";

  if (state.kind === "reading") {
    const s = READING_STYLE[state.status];
    return (
      <div
        className={cx(base, s.box, justSaved && "animate-glow")}
        aria-label={`${label} ${state.reading.value} ${s.text}`}
      >
        <span className="text-[14px] md:text-[16px]">{label}</span>
        <span className="text-[30px] leading-none font-bold md:text-[40px]">
          {state.reading.value}
          {s.mark ? (
            <span className="ml-0.5 text-[20px] md:text-[26px]">{s.mark}</span>
          ) : null}
        </span>
      </div>
    );
  }
  if (state.kind === "missed") {
    return (
      <div
        className={cx(
          base,
          "border-[2.5px] border-missed bg-surface text-missed",
        )}
        aria-label={`${label} ${t("ลืมกรอก")}`}
      >
        <span className="text-[14px] font-semibold md:text-[16px]">
          {label}
        </span>
        <span className="text-[30px] leading-none font-bold md:text-[40px]">
          !
        </span>
      </div>
    );
  }
  if (state.kind === "none") return null;
  if (state.kind === "open") {
    return (
      <div
        className={cx(base, "border-[1.5px] border-dashed border-pending-line bg-surface text-muted")}
        aria-label={`${label} ${t("ยังไม่ได้กรอก")}`}
      >
        <span className="text-[14px] md:text-[16px]">{label}</span>
        <span className="text-[20px] font-bold md:text-[26px]">+</span>
      </div>
    );
  }
  return (
    <div
      className={cx(
        base,
        "border-[1.5px] border-dashed bg-surface text-muted",
        state.kind === "due" ? "border-accent" : "border-pending-line",
      )}
      aria-label={
        state.kind === "due"
          ? `${label} ${t("ถึงเวลาตรวจ")}`
          : `${label} ${t("ตรวจเวลา")} ${state.time}`
      }
    >
      <span className="text-[14px] md:text-[16px]">{label}</span>
      <span
        className={cx(
          "text-[20px] font-bold md:text-[26px]",
          state.kind === "due" && "text-accent",
        )}
      >
        {state.time}
      </span>
    </div>
  );
}

type NotifItem = {
  id: string;
  icon: ReactNode;
  tile: string;
  title: string;
  subtitle: string;
  href: string;
  unread: boolean;
};

function NotificationRow({ n }: { n: NotifItem }) {
  return (
    <Link
      href={n.href}
      className="flex min-h-[70px] items-center gap-4 px-4 py-3 transition hover:bg-tint-1/60 md:min-h-[82px] md:px-6"
    >
      <span
        className={cx(
          "grid size-10 shrink-0 place-items-center rounded-xl md:size-12 md:rounded-[14px]",
          n.tile,
        )}
      >
        {n.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold text-ink md:text-[17px]">
          {n.title}
        </span>
        <span className="mt-0.5 block text-[14px] text-muted md:text-[15px]">
          {n.subtitle}
        </span>
      </span>
      {n.unread ? (
        <span
          className="size-2.5 shrink-0 rounded-full bg-accent"
          aria-label={t("ยังไม่ได้อ่าน")}
        />
      ) : null}
    </Link>
  );
}

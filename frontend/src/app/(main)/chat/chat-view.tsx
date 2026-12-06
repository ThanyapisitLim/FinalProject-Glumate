"use client";

import Link from "next/link";
import { Fragment, use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SyringeIcon } from "@/components/icons";
import { RxChangeBadges } from "@/components/rx-change-badge";
import { markChatRead, refreshChat, useChat, type ChatMessage, type Doctor } from "@/lib/chat";
import { prescriptionChanges } from "@/lib/prescription-changes";
import { usePrescriptions, type Prescription } from "@/lib/prescriptions";
import {
  cx,
  formatDayLabel,
  formatTime,
  startOfDay,
  toIsoDate,
} from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

/** How often an open chat checks for the doctor's reply. */
const REFRESH_MS = 30_000;
const WIDTH = "mx-auto w-full max-w-[720px]";

export function ChatView() {
  use(browser("The chat is loaded in the browser and kept in memory."));
  useRequirePatient();
  const chat = useChat();
  // The "คำสั่งยาใหม่" cards say what changed in each prescription.
  const prescriptions = usePrescriptions();
  const now = new Date(useNow(30_000));
  // Only messages that arrive while the chat is open slide in, so opening it doesn't flicker.
  const [openedAt] = useState(() => Date.now());

  // Oldest first, as the API sends them.
  const items = chat.messages;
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
    if (chat.unread) markChatRead();
  }, [chat.unread]);

  // useChat() refreshes when the chat opens; keep checking while it stays open.
  useEffect(() => {
    const timer = setInterval(refreshChat, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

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
        className={cx(WIDTH, "space-y-4 px-4 pt-4 pb-24 md:px-8 md:pt-6")}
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
            <li className={new Date(item.at).getTime() > openedAt ? "animate-message-in" : undefined}>
              {renderItem(item, chat.doctor, prescriptions)}
            </li>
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

function renderItem(item: ChatMessage, doctor: Doctor, prescriptions: Prescription[]) {
  const time = formatTime(new Date(item.at));
  const doctorName = doctor.name || t("คุณหมอ");

  // A new prescription from the doctor: the whole card opens its details.
  if (item.sender === "system") {
    const n = prescriptions.findIndex((rx) => rx.id === item.prescriptionId);
    // Falls back to the first insulin only if the prescription isn't loaded.
    const changes = n >= 0 ? prescriptionChanges(prescriptions[n].items, prescriptions[n + 1]?.items) : null;
    return (
      <div className="flex items-end gap-2 pr-2 min-[360px]:pr-6">
        <DoctorAvatar doctor={doctor} />
        <div className="w-full max-w-[320px] min-w-0 md:max-w-[360px]">
          <Sender name={doctorName} time={time} />
          <Link
            href={`/meds/${item.prescriptionId}`}
            className="block rounded-[20px] rounded-bl-md border-[1.5px] border-[#F7C948] bg-notice-bg p-4 transition hover:brightness-[0.98] focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none"
          >
            <span className="flex items-center gap-2 text-[14px] font-bold text-notice">
              <SyringeIcon size={18} />
              {t("คำสั่งยาใหม่")}
            </span>
            {changes ? (
              <span className="mt-2 block divide-y divide-[#F7C948]/40 rounded-[14px] bg-white/75 px-3">
                {changes.map((c, i) => {
                  const stopped = c.status === "stopped";
                  return (
                    <span key={i} className="block py-2.5">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cx("min-w-0 font-bold", stopped ? "text-muted line-through" : "text-ink")}>
                          {c.item.insulin}
                        </span>
                        <span className={cx("shrink-0 font-bold", stopped ? "text-muted line-through" : "text-accent")}>
                          {c.item.doseUnits} {t("ยูนิต")}
                        </span>
                      </span>
                      <span className="block text-[14px] text-muted">{c.item.injectTime}</span>
                      <RxChangeBadges change={c} className="mt-1.5" />
                    </span>
                  );
                })}
              </span>
            ) : (
              <>
                <span className="mt-2 block text-[17px] font-bold text-ink">{item.title}</span>
                <span className="block text-[26px] leading-tight font-bold text-accent">
                  {item.dose} {t("ยูนิต")}
                </span>
                {item.more ? (
                  <span className="mt-0.5 block text-[14px] text-body">{t("และยาอีก {n} รายการ", { n: item.more })}</span>
                ) : null}
              </>
            )}
            <span className="mt-3 flex items-center justify-end gap-1 text-[15px] font-bold text-accent">
              {t("ดูรายละเอียด")}
              <ChevronRightIcon size={18} strokeWidth={2.4} />
            </span>
          </Link>
        </div>
      </div>
    );
  }

  if (item.sender === "doctor") {
    return (
      <div className="flex items-end gap-2 pr-2 min-[360px]:pr-6">
        <DoctorAvatar doctor={doctor} />
        <div className="max-w-[82%] min-w-0 md:max-w-[70%]">
          <Sender name={doctorName} time={time} />
          <div className="min-w-[180px] rounded-[20px] rounded-bl-md bg-surface px-4 py-3 shadow-card">
            <MessageContent subject={item.subject} body={item.body} photos={item.photos} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-end pl-8 min-[360px]:pl-12">
      <div className="max-w-full min-w-0 md:max-w-[70%]">
        <Sender name={t("คุณ")} time={time} read={!!item.readAt} right />
        <div className="min-w-[180px] rounded-[20px] rounded-br-md bg-primary-surface px-4 py-3">
          <MessageContent subject={item.subject} body={item.body} photos={item.photos} />
        </div>
      </div>
    </div>
  );
}

/** Who wrote it and when, above the bubble. */
function Sender({ name, time, read, right }: { name: string; time: string; read?: boolean; right?: boolean }) {
  return (
    <p className={cx("mb-1 px-1 text-[13px] text-muted", right && "text-right")}>
      <span className="font-bold text-body">{name}</span> · <time>{time}</time>
      {read ? ` · ${t("อ่านแล้ว")}` : null}
    </p>
  );
}

/** The subject as a heading, then the message under a thin line, then photos. Same on both sides. */
function MessageContent({ subject, body, photos }: { subject: string; body: string; photos: string[] }) {
  return (
    <>
      {subject ? <p className="text-[17px] leading-snug font-bold text-ink">{subject}</p> : null}
      {subject && body ? <hr className="my-2 border-ink/10" /> : null}
      {body ? <p className="text-[16px] whitespace-pre-line text-body">{body}</p> : null}
      <Photos photos={photos} />
    </>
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

/** Photos attached to a message, from either side. Tapping one opens it full size. */
function Photos({ photos }: { photos: string[] }) {
  if (!photos.length) return null;
  return (
    <ul className="mt-2.5 grid grid-cols-2 gap-1.5">
      {photos.map((src, i) => (
        <li key={i} className="aspect-square overflow-hidden rounded-[12px] bg-white/50">
          <a href={src} target="_blank" rel="noopener" className="block size-full">
            {/* eslint-disable-next-line @next/next/no-img-element -- private photo behind the session cookie */}
            <img src={src} alt={t("รูปที่ {n}", { n: i + 1 })} className="size-full object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}

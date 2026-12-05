"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon, CloseIcon, ImageIcon, SendIcon, SyringeIcon } from "@/components/icons";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { RxChangeList } from "@/components/doctor/rx-changes";
import { Avatar, Card, PageTitle, dashInput, primaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { markPatientMessagesRead, sendDoctorMessage, type DoctorMessage, type DoctorPatient } from "@/lib/doctor/data";
import {
  TYPE_LABEL,
  fullName,
  initialOf,
  previousOf,
  rxChanges,
  readingStatus,
  regimenShort,
  slotText,
  weekStats,
} from "@/lib/doctor/derive";
import { whenText } from "@/lib/doctor/dates";
import { cx, daysBetween, formatDateYear, formatTime, fromIsoDate } from "@/lib/format";
import { fileToThumbnail } from "@/lib/image";
import { useNow } from "@/lib/use-now";

/** Same limits as the patient's "ข้อความใหม่" form (backend/src/utils/message-input.ts). */
const MAX_PHOTOS = 4;
const PHOTO_SIDE = 1600;

const STATUS_TEXT = { ok: "text-ok", high: "text-high", low: "text-low" } as const;
const STATUS_MARK = { ok: "", high: " ↑", low: " ↓" } as const;

export function ChatView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  return <Chat key={p.id} patient={p} />;
}

function Chat({ patient: p }: { patient: DoctorPatient }) {
  const now = new Date(useNow(60_000));
  // Keep the "ใหม่" marks for this visit, then mark them read.
  const [fresh] = useState(() => new Set(p.messages.filter((m) => m.sender === "patient" && !m.readAt).map((m) => m.id)));
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markPatientMessagesRead(p.id);
  }, [p.id]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [p.messages.length]);

  return (
    <>
      <PageTitle title="สนทนา" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="flex flex-col overflow-hidden lg:h-[calc(100dvh-190px)] lg:min-h-[640px]">
          <header className="flex items-center gap-3 border-b border-divider px-5 py-4 md:px-7">
            <Avatar text={initialOf(p)} className="size-11 text-[17px]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-bold text-ink">{fullName(p)}</p>
              <p className="text-[14px] text-muted">HN {p.hn} · แชทจากแอป Glumate</p>
            </div>
            <p className="hidden text-[13px] text-muted md:block">ผู้ป่วยเห็นคำตอบในหน้าแชทของแอป</p>
          </header>
          <div ref={scroller} className="flex max-h-[60vh] min-h-[240px] flex-1 flex-col overflow-y-auto px-5 py-6 md:px-7 lg:max-h-none">
            {/* mt-auto keeps the conversation at the bottom, next to the reply form, like other chat apps */}
            <div className="mt-auto space-y-5">
              {p.messages.length === 0 ? (
                <p className="py-16 text-center text-[16px] text-muted">ยังไม่มีข้อความ ผู้ป่วยส่งข้อความหาคุณได้จากแอป</p>
              ) : null}
              {p.messages.map((m, i) => {
                const day = new Date(m.at);
                const prev = p.messages[i - 1];
                const newDay = !prev || daysBetween(new Date(prev.at), day) !== 0;
                return (
                  <div key={m.id}>
                    {newDay ? <DayDivider date={day} now={now} /> : null}
                    <Message message={m} patient={p} fresh={fresh.has(m.id)} />
                  </div>
                );
              })}
            </div>
          </div>

          <ReplyForm patientId={p.id} />
        </Card>

        <div className="space-y-5 xl:sticky xl:top-[100px] xl:self-start">
          <Context patient={p} now={now} />
        </div>
      </div>
    </>
  );
}

function DayDivider({ date, now }: { date: Date; now: Date }) {
  const diff = daysBetween(date, now);
  return (
    <p className="mb-4 text-center">
      <span className="inline-block rounded-full bg-tint-2 px-4 py-1 text-[14px] text-body">
        {diff === 0 ? `วันนี้ · ${formatDateYear(date)}` : formatDateYear(date)}
      </span>
    </p>
  );
}

/** Who sent it, above the bubble: the patient's name on the left, "คุณ" on the right. */
function Sender({ name, time, right }: { name: string; time: string; right?: boolean }) {
  return (
    <p className={cx("mb-1 text-[13px] text-muted", right && "text-right")}>
      <span className="font-bold text-body">{name}</span> · {time}
    </p>
  );
}

function Message({ message: m, patient, fresh }: { message: DoctorMessage; patient: DoctorPatient; fresh: boolean }) {
  const time = formatTime(new Date(m.at));

  // A prescription the doctor sent: the patient sees it as a card in the app's chat.
  if (m.sender === "system") {
    const rx = patient.prescriptions.find((x) => x.id === m.prescriptionId);
    return (
      <div className="flex justify-end">
        <div className="w-full max-w-[520px]">
          <Sender name="คุณ" time={time} right />
          <div className="rounded-[20px] rounded-br-[8px] border-[1.5px] border-[#F7C948] bg-notice-bg px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-white/70 text-notice">
                <SyringeIcon size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold text-ink">คำสั่งยาใหม่</p>
                {rx ? (
                  <p className="text-[13px] text-notice">เริ่มใช้ {formatDateYear(fromIsoDate(rx.effectiveFrom))}</p>
                ) : null}
              </div>
              <Link
                href={`/doctor/patients/${patient.id}/meds`}
                className="shrink-0 text-[14px] font-bold text-accent hover:text-accent-hover"
              >
                ดูประวัติยา
              </Link>
            </div>
            {rx ? (
              <div className="mt-3 rounded-[14px] bg-white/80 px-4 py-1">
                <RxChangeList changes={rxChanges(rx, previousOf(patient.prescriptions, rx))} small />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (m.sender === "doctor") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%]">
          <Sender name="คุณ" time={time} right />
          <div className="rounded-[20px] rounded-br-[8px] bg-primary-surface px-5 py-4">
            {m.subject ? <p className="text-[16px] font-bold text-on-primary">{m.subject}</p> : null}
            {m.subject && m.body ? <hr className="my-2 border-on-primary/15" /> : null}
            {m.body ? <p className="text-[16px] whitespace-pre-wrap text-on-primary">{m.body}</p> : null}
            <Photos photos={m.photos} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-end gap-3">
      <Avatar text={initialOf(patient)} className="mb-1 size-10 text-[15px]" />
      <div className="max-w-[78%]">
        <Sender name={patient.firstName ?? fullName(patient)} time={time} />
        <div
          className={cx(
            "rounded-[20px] rounded-bl-[8px] bg-surface px-5 py-4",
            fresh ? "border-2 border-primary" : "border-[1.5px] border-divider",
          )}
        >
          {m.subject ? (
            <p className="flex flex-wrap items-center gap-2 text-[16px] font-bold text-ink">
              {m.subject}
              {fresh ? <span className="rounded-full bg-missed px-2.5 py-0.5 text-[12px] text-white">ใหม่</span> : null}
            </p>
          ) : null}
          {m.subject && m.body ? <hr className="my-2 border-ink/10" /> : null}
          {m.body ? <p className="text-[16px] whitespace-pre-wrap text-body">{m.body}</p> : null}
          <Photos photos={m.photos} />
        </div>
      </div>
    </div>
  );
}

function Photos({ photos }: { photos: string[] }) {
  if (!photos.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {photos.map((src, i) =>
        src ? (
          <a key={i} href={src} target="_blank" rel="noreferrer" className="block size-24 overflow-hidden rounded-[14px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
            <img src={src} alt={`รูปที่ ${i + 1}`} className="size-full object-cover" />
          </a>
        ) : (
          <span
            key={i}
            className={cx("grid size-24 place-items-center rounded-[14px]", i % 2 ? "bg-high-bg text-high" : "bg-tint-3 text-accent")}
            title="รูปตัวอย่าง"
          >
            <ImageIcon size={28} />
          </span>
        ),
      )}
    </div>
  );
}

/** หัวเรื่อง + ข้อความ + แนบรูป, like the patient's "ข้อความใหม่" form. */
function ReplyForm({ patientId }: { patientId: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const canSend = (subject.trim() !== "" || body.trim() !== "") && !busy && !sending;

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const room = MAX_PHOTOS - photos.length;
      const thumbs = await Promise.all([...files].slice(0, room).map((f) => fileToThumbnail(f, PHOTO_SIDE, 0.82)));
      setPhotos((p) => [...p, ...thumbs].slice(0, MAX_PHOTOS));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError("");
    try {
      await sendDoctorMessage(patientId, { subject: subject.trim(), body: body.trim(), photos });
    } catch (err) {
      // The draft stays so the doctor can try again.
      setError(errorMessage(err));
      return;
    } finally {
      setSending(false);
    }
    setSubject("");
    setBody("");
    setPhotos([]);
  }

  return (
    <form onSubmit={submit} className="shrink-0 space-y-3 border-t border-divider bg-tint-1/40 px-5 py-4 md:px-7">
      <label htmlFor="reply-subject" className="sr-only">
        หัวเรื่อง
      </label>
      <input
        id="reply-subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        maxLength={255}
        placeholder="หัวเรื่อง เช่น ปรับอาหารมื้อเช้า"
        className={cx(dashInput, "h-11 font-bold placeholder:font-normal")}
      />
      <label htmlFor="reply-body" className="sr-only">
        ข้อความ
      </label>
      <textarea
        id="reply-body"
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
        maxLength={2000}
        placeholder="พิมพ์ข้อความตอบกลับผู้ป่วย"
        className={cx(dashInput, "h-auto resize-none py-3")}
      />

      {photos.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="รูปที่แนบ">
          {photos.map((src, i) => (
            <li key={i} className="relative size-20 overflow-hidden rounded-[14px] bg-tint-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
              <img src={src} alt={`รูปที่ ${i + 1}`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                aria-label={`ลบรูปที่ ${i + 1}`}
                className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-[#6B4A5A]/85 text-white transition hover:bg-[#6B4A5A]"
              >
                <CloseIcon size={14} strokeWidth={2.4} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <label
          className={cx(
            "inline-flex h-11 cursor-pointer items-center gap-2 rounded-[12px] border-[1.5px] border-line bg-surface px-4 text-[15px] font-bold text-accent transition focus-within:ring-[3px] focus-within:ring-accent/30 hover:border-primary",
            (busy || photos.length >= MAX_PHOTOS) && "pointer-events-none opacity-50",
          )}
        >
          <ImageIcon size={20} />
          {busy ? "กำลังเตรียมรูป…" : `แนบรูป ${photos.length}/${MAX_PHOTOS}`}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            disabled={photos.length >= MAX_PHOTOS}
            className="sr-only"
            onChange={(e) => addPhotos(e.target.files)}
          />
        </label>
        <button type="submit" disabled={!canSend} className={cx(primaryBtn, "ml-auto")}>
          <SendIcon size={20} />
          {sending ? "กำลังส่ง…" : "ส่งข้อความ"}
        </button>
      </div>
      <p role="alert" className={error ? "text-[14px] font-bold text-missed" : "sr-only"}>
        {error}
      </p>
      <p className="text-[13px] text-muted">ผู้ป่วยจะได้รับแจ้งเตือน &quot;คุณหมอตอบกลับแล้ว&quot; · กด ⌘/Ctrl + Enter เพื่อส่ง</p>
    </form>
  );
}

function Context({ patient: p, now }: { patient: DoctorPatient; now: Date }) {
  const recent = p.readings
    .toSorted((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
    .slice(0, 3);
  const type = recent[0]?.testType ?? "pre";
  const week = weekStats(p, type, now);
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-[18px] font-bold text-ink">ข้อมูลประกอบการตอบ</h2>
      <dl className="space-y-3 text-[15px]">
        {recent.map((r) => {
          const s = readingStatus(p, r);
          return (
            <div key={r.id} className="flex justify-between gap-3">
              <dt className="text-body">
                {whenText(fromIsoDate(r.date), now, false)} {slotText(r.testType, r.meal)}
              </dt>
              <dd className={cx("font-bold whitespace-nowrap", STATUS_TEXT[s])}>
                {r.value}
                {STATUS_MARK[s]}
              </dd>
            </div>
          );
        })}
        <div className="flex justify-between gap-3">
          <dt className="text-body">{TYPE_LABEL[type]} 7 วัน · ในเกณฑ์</dt>
          <dd className="font-bold text-ink">{week.inRangePct === null ? "–" : `${week.inRangePct}%`}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-body">ยาปัจจุบัน</dt>
          <dd className="text-right font-bold text-ink">{regimenShort(p.prescriptions[0]?.items ?? [])}</dd>
        </div>
      </dl>
      <Link
        href={`/doctor/patients/${p.id}/logbook`}
        className="mt-4 inline-flex items-center gap-1 text-[16px] font-bold text-accent hover:text-accent-hover"
      >
        ดูตารางน้ำตาล <ArrowRightIcon size={18} strokeWidth={2.2} />
      </Link>
    </Card>
  );
}

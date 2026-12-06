"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { use, useRef, useState } from "react";
import { browser } from "react-dom";
import { CameraIcon, CloseIcon, TrashIcon } from "@/components/icons";
import {
  FormError,
  Label,
  Segmented,
  TextInput,
  inputClass,
  primaryButtonClass,
} from "@/components/ui";
import { flash } from "@/lib/flash";
import { errorMessage } from "@/lib/api";
import {
  cx,
  daysBetween,
  formatFullDate,
  formatMonthShort,
  formatShortDate,
  formatTime,
  fromIsoDate,
  hhmmNow,
  isIsoDate,
  onlyDigits,
  toIsoDate,
} from "@/lib/format";
import {
  MEALS,
  MEAL_LABEL,
  TEST_TYPE_LABEL,
  glucoseStatus,
  thresholdLabel,
  type Meal,
  type TestType,
} from "@/lib/glucose";
import { fileToThumbnail } from "@/lib/image";
import { PhotoError, findReading, removeReading, saveReading, useLogbook, type Logbook } from "@/lib/logbook";
import { dueTime, recordOpensAt, scheduledTestType, toMinutes, tooEarlyToRecord } from "@/lib/schedule";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

const TEST_TYPES: TestType[] = ["pre", "pp1h", "pp2h"];
const TEST_SHORT: Record<TestType, string> = {
  pre: t("ก่อนอาหาร"),
  pp1h: t("หลัง 1 ชม."),
  pp2h: t("หลัง 2 ชม."),
};
const MIN_VALUE = 20;
const MAX_VALUE = 600;
/** A clock a few minutes fast on the phone shouldn't block a value just measured. */
const CLOCK_SLACK_MIN = 5;



type Fields = {
  time: string;
  value: string;
  food: string;
  /** data URL when newly taken, otherwise the saved photo */
  photo: string | null;
  note: string;
};

/**
 * An empty slot starts with no time: the patient enters when they actually tested (or taps "now"), so a
 * scheduled time is never saved as if it were measured. When they pressed save is recorded on its own
 * (Reading.recordedAt), so the doctor can tell late entries.
 */
function fieldsFor(book: Logbook, date: string, meal: Meal, testType: TestType): Fields {
  const r = findReading(book, date, meal, testType);
  if (r) {
    return {
      time: r.time,
      value: String(r.value),
      food: r.food,
      photo: r.photo,
      note: r.note,
    };
  }
  return {
    time: "",
    value: "",
    food: "",
    photo: null,
    note: "",
  };
}

/** "6 ธ.ค. 00:29" */
const savedText = (iso: string) => `${formatShortDate(new Date(iso))} ${formatTime(new Date(iso))}`;

export function RecordForm() {
  use(browser("Readings are loaded in the browser and kept in memory."));
  const params = useSearchParams();
  // A different slot in the URL starts a fresh form (screens are kept mounted between visits).
  return <RecordFormBody key={params.toString()} />;
}

function RecordFormBody() {
  useRequirePatient();

  const router = useRouter();
  const params = useSearchParams();
  const book = useLogbook();
  const [now] = useState(() => new Date());

  // The date is fixed for this screen (handoff §5 page 6). Never allow a future date.
  const todayIso = toIsoDate(now);
  const qDate = params.get("date");
  const date = isIsoDate(qDate) && qDate <= todayIso ? qDate : todayIso;
  const isToday = date === todayIso;
  const qMeal = params.get("meal") as Meal | null;
  const qType = params.get("type") as TestType | null;

  const [meal, setMeal] = useState<Meal>(() =>
    qMeal && MEALS.includes(qMeal) ? qMeal : "breakfast",
  );
  const [testType, setTestType] = useState<TestType>(() =>
    qType && TEST_TYPES.includes(qType)
      ? qType
      : (scheduledTestType(date, book) ?? "pre"),
  );
  const [fields, setFields] = useState(() =>
    fieldsFor(book, date, meal, testType),
  );
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const existing = findReading(book, date, meal, testType);
  const threshold = book.thresholds[testType];
  const value = Number(fields.value);
  // Today: a slot can't be recorded long before its test time, and the time can't be in the future.
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const tooEarly = isToday && !existing && tooEarlyToRecord(meal, testType, now);
  const timeInFuture =
    isToday && /^\d{2}:\d{2}$/.test(fields.time) && toMinutes(fields.time) > nowMinutes + CLOCK_SLACK_MIN;
  const valid =
    !tooEarly &&
    !timeInFuture &&
    fields.value !== "" &&
    value >= MIN_VALUE &&
    value <= MAX_VALUE &&
    /^\d{2}:\d{2}$/.test(fields.time);
  const status =
    fields.value !== "" && value >= MIN_VALUE
      ? glucoseStatus(value, threshold)
      : null;
  const day = fromIsoDate(date);

  // Switching meal / test type loads whatever is already saved for that slot.
  function selectSlot(nextMeal: Meal, nextType: TestType) {
    setMeal(nextMeal);
    setTestType(nextType);
    setFields(fieldsFor(book, date, nextMeal, nextType));
    setError("");
  }

  const set = <K extends keyof Fields>(key: K, v: Fields[K]) =>
    setFields((f) => ({ ...f, [key]: v }));

  function close() {
    if (window.history.length > 1) router.back();
    else router.replace("/logbook");
  }

  async function addPhoto(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    try {
      set("photo", await fileToThumbnail(files[0]));
    } catch {
      setError(t("เปิดรูปนี้ไม่ได้ กรุณาลองรูปอื่น"));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid || busy || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = await saveReading(
        {
          date,
          meal,
          testType,
          time: fields.time,
          value,
          food: fields.food.trim(),
          photo: fields.photo,
          note: fields.note.trim(),
        },
      );
      // This screen stays mounted: keep the stored photo, so saving again doesn't upload it twice.
      set("photo", saved.photo);
      flash("saved", saved.id);
      close();
    } catch (err) {
      setError(err instanceof PhotoError ? err.message : errorMessage(err));
    }
    setSaving(false);
  }

  async function handleDelete() {
    if (!existing || busy || saving) return;
    const slot = `${formatShortDate(day)} ${t("มื้อ{meal}", { meal: MEAL_LABEL[meal] })} ${TEST_TYPE_LABEL[testType]}`;
    if (!window.confirm(t("ลบค่า {value} ({slot})? ลบแล้วกู้คืนไม่ได้", { value: existing.value, slot }))) return;
    setSaving(true);
    setError("");
    try {
      await removeReading(existing.id);
      // This screen stays mounted: show an empty slot next time.
      setFields(fieldsFor({ ...book, readings: [] }, date, meal, testType));
      flash("deleted");
      close();
    } catch (err) {
      setError(errorMessage(err));
    }
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b land:static border-divider bg-surface px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-3 md:px-8 md:pt-[calc(20px+env(safe-area-inset-top))] md:pb-4">
        <div className="mx-auto flex max-w-[640px] items-center justify-between gap-2">
          <h1 className="text-[22px] font-bold text-ink md:text-[26px]">
            {existing ? t("แก้ไขค่าน้ำตาล") : t("บันทึกค่าน้ำตาล")}
          </h1>
          <button
            type="button"
            onClick={close}
            aria-label={t("ปิด")}
            className="-mr-2 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
          >
            <CloseIcon size={26} strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="px-4 md:px-8">
        <div className="mx-auto w-full max-w-[640px] space-y-6 pt-4 pb-6 md:space-y-7 md:pt-6">
          {/* Date being recorded — display only */}
          <div className="flex items-center gap-4 rounded-[22px] bg-tint-1 p-4">
            <div className="flex size-[52px] shrink-0 flex-col items-center justify-center rounded-[14px] bg-surface shadow-card">
              <span className="text-[11px] leading-none font-bold text-accent">
                {formatMonthShort(day)}
              </span>
              <span className="text-[22px] leading-tight font-bold text-accent">
                {day.getDate()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-muted">{t("วันที่กำลังจะกรอก")}</p>
              <p className="text-[17px] font-bold text-ink md:text-[18px] leading-snug">
                {formatFullDate(day)}
              </p>
            </div>
            {daysBetween(day, now) <= 1 ? (
              <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-[13px] font-bold text-on-primary">
                {isToday ? t("วันนี้") : t("เมื่อวาน")}
              </span>
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-[15px] font-semibold text-ink">{t("มื้ออาหาร")}</p>
            <Segmented
              label={t("มื้ออาหาร")}
              options={MEALS.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
              value={meal}
              onChange={(m) => selectSlot(m, testType)}
            />
          </div>

          <div>
            <p className="mb-2 text-[15px] font-semibold text-ink">
              {t("ประเภทการตรวจ")}
            </p>
            <Segmented
              label={t("ประเภทการตรวจ")}
              options={TEST_TYPES.map((type) => ({
                value: type,
                label: TEST_SHORT[type],
              }))}
              value={testType}
              onChange={(type) => selectSlot(meal, type)}
            />
          </div>

          {tooEarly ? (
            <p role="status" className="rounded-[14px] bg-tint-1 px-4 py-3 text-[15px] leading-relaxed text-body">
              <strong className="font-bold text-ink">
                {t("ยังไม่ถึงเวลาตรวจมื้อ{meal}", { meal: MEAL_LABEL[meal] })} · {TEST_TYPE_LABEL[testType]}
              </strong>
              <br />
              {t("ปกติตรวจเวลา {due} น. บันทึกได้ตั้งแต่ {from} น.", {
                due: dueTime(meal, testType),
                from: recordOpensAt(meal, testType),
              })}
            </p>
          ) : null}

          <div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-4">
              <div>
                <Label htmlFor="time">{t("เวลาที่ตรวจ")}</Label>
                <input
                  id="time"
                  type="time"
                  required
                  value={fields.time}
                  onChange={(e) => set("time", e.target.value)}
                  aria-invalid={timeInFuture || undefined}
                  aria-describedby={timeInFuture ? "time-error" : undefined}
                  className={cx(
                    inputClass,
                    "h-14 px-2 text-center text-[17px] md:text-[18px]",
                    timeInFuture && "border-missed focus:border-missed",
                  )}
                />
                {timeInFuture ? (
                  <p id="time-error" className="mt-1.5 text-[13px] font-semibold text-missed">
                    {t("เวลาเลยตอนนี้ไปแล้ว")}
                  </p>
                ) : !fields.time ? (
                  isToday ? (
                    <button
                      type="button"
                      onClick={() => set("time", hhmmNow())}
                      className="mt-1.5 rounded-full bg-tint-1 px-3 py-1.5 text-[14px] font-semibold text-accent transition hover:bg-tint-3 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/30"
                    >
                      {t("ตอนนี้ {time}", { time: hhmmNow() })}
                    </button>
                  ) : (
                    <p className="mt-1.5 text-[13px] text-muted">{t("ใส่เวลาที่เจาะเลือดจริง")}</p>
                  )
                ) : existing ? (
                  <p className="mt-1.5 text-[13px] text-muted">
                    {t("บันทึกเมื่อ {when}", { when: savedText(existing.recordedAt) })}
                    {existing.editedAt.slice(0, 16) !== existing.recordedAt.slice(0, 16)
                      ? ` · ${t("แก้ไข {when}", { when: savedText(existing.editedAt) })}`
                      : ""}
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="value">{t("ค่าน้ำตาล")}</Label>
                <TextInput
                  id="value"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  suffix="mg/dL"
                  value={fields.value}
                  onChange={(e) =>
                    set("value", onlyDigits(e.target.value).slice(0, 3))
                  }
                  aria-describedby="status"
                  className="h-14 text-[28px] font-bold"
                />
              </div>
            </div>

            <p
              id="status"
              aria-live="polite"
              className={cx(
                "mt-3 flex min-h-12 items-center rounded-[14px] px-4 text-[15px] font-semibold",
                status === "ok" && "bg-ok-bg text-ok",
                status === "high" && "bg-high-bg text-high",
                status === "low" && "bg-low-bg text-low",
                status === null && "bg-tint-1/70 text-muted",
              )}
            >
              {status === "ok" && t("✓ อยู่ในเกณฑ์")}
              {status === "high" && t("↑ สูงกว่าเกณฑ์")}
              {status === "low" && t("↓ ต่ำกว่าเกณฑ์")}
              {status === null && `${t("เกณฑ์")} ${thresholdLabel(threshold)}`}
              {status !== null ? (
                <span className="ml-auto text-[13px] font-normal opacity-80">
                  {t("เกณฑ์")} {thresholdLabel(threshold)}
                </span>
              ) : null}
            </p>
            {fields.value !== "" && value > MAX_VALUE ? (
              <p className="mt-2 text-[13px] text-missed">
                {t("ค่าเกิน {max} โปรดตรวจสอบอีกครั้ง", { max: MAX_VALUE })}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="food">{t("อาหารมื้อนี้")}</Label>
            <textarea
              id="food"
              rows={3}
              placeholder={t("กินอะไรไปบ้าง")}
              value={fields.food}
              onChange={(e) => set("food", e.target.value)}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
            {fields.photo ? (
              <div className="relative mt-3 aspect-square w-1/2 overflow-hidden rounded-[14px] bg-tint-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- private photo, must not go through the image cache */}
                <img src={fields.photo} alt={t("รูปอาหาร")} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => set("photo", null)}
                  aria-label={t("ลบรูปอาหาร")}
                  className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-[#6B4A5A]/85 text-white"
                >
                  <CloseIcon size={18} strokeWidth={2.4} />
                </button>
              </div>
            ) : (
              <label
                className={cx(
                  "mt-3 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-primary bg-tint-1/60 text-[15px] font-semibold text-accent transition hover:bg-tint-1",
                  busy && "pointer-events-none opacity-60",
                )}
              >
                <CameraIcon size={20} />
                {busy ? t("กำลังเตรียมรูป…") : t("ถ่ายรูปอาหาร")}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => addPhoto(e.target.files)}
                />
              </label>
            )}
          </div>

          <div>
            <Label htmlFor="note">{t("หมายเหตุเพิ่มเติม")}</Label>
            <textarea
              id="note"
              rows={2}
              placeholder={t("(ไม่บังคับ)")}
              value={fields.note}
              onChange={(e) => set("note", e.target.value)}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto land:static border-t border-divider bg-surface/95 px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur md:px-8">
        <FormError message={error} />
        <div className="mx-auto flex max-w-[640px] gap-3">
          {existing ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy || saving}
              aria-label={t("ลบค่านี้")}
              title={t("ลบค่านี้")}
              className="grid h-[62px] w-14 shrink-0 place-items-center rounded-[14px] border-[1.5px] border-missed text-missed transition hover:bg-missed-bg disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-missed/30"
            >
              <TrashIcon size={22} />
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!valid || busy || saving}
            className={cx(primaryButtonClass, "h-[62px] min-w-0 flex-1 flex-col gap-0")}
          >
            <span>{saving ? t("รอสักครู่…") : existing ? t("บันทึกการแก้ไข") : t("บันทึก")}</span>
            <span className="text-[13px] font-normal">
              {formatShortDate(day)} · {t("มื้อ{meal}", { meal: MEAL_LABEL[meal] })} ·{" "}
              {TEST_TYPE_LABEL[testType]}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

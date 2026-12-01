"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { use, useRef, useState } from "react";
import { browser } from "react-dom";
import { CameraIcon, CloseIcon } from "@/components/icons";
import {
  Label,
  Segmented,
  TextInput,
  inputClass,
  primaryButtonClass,
} from "@/components/ui";
import { findReading, saveReading, type Db, type Reading } from "@/lib/db";
import {
  cx,
  daysBetween,
  formatFullDate,
  formatMonthShort,
  formatShortDate,
  fromIsoDate,
  hhmmNow,
  isIsoDate,
  onlyDigits,
  toIsoDate,
} from "@/lib/format";
import {
  DEFAULT_THRESHOLDS,
  MEALS,
  MEAL_LABEL,
  TEST_TYPE_LABEL,
  glucoseStatus,
  thresholdLabel,
  type Meal,
  type TestType,
} from "@/lib/glucose";
import { fileToThumbnail } from "@/lib/image";
import { dueTime, scheduledTestType } from "@/lib/schedule";
import { useRequirePatient } from "@/lib/use-require-patient";
import { useDb } from "@/lib/use-storage";

const TEST_TYPES: TestType[] = ["pre", "pp1h", "pp2h"];
const TEST_SHORT: Record<TestType, string> = {
  pre: "ก่อนอาหาร",
  pp1h: "หลัง 1 ชม.",
  pp2h: "หลัง 2 ชม.",
};
const MAX_FOOD_PHOTOS = 3;
const MIN_VALUE = 20;
const MAX_VALUE = 600;

type Fields = {
  time: string;
  value: string;
  food: string;
  foodPhotos: string[];
  note: string;
};

function fieldsFor(
  db: Db,
  date: string,
  meal: Meal,
  testType: TestType,
  isToday: boolean,
): Fields {
  const r: Reading | undefined = findReading(db, date, meal, testType);
  if (r) {
    return {
      time: r.time,
      value: String(r.value),
      food: r.food,
      foodPhotos: r.foodPhotos,
      note: r.note,
    };
  }
  return {
    time: isToday ? hhmmNow() : dueTime(meal, testType),
    value: "",
    food: "",
    foodPhotos: [],
    note: "",
  };
}

export function RecordForm() {
  use(browser("Readings are kept on this device."));
  const params = useSearchParams();
  // A different slot in the URL starts a fresh form (screens are kept mounted between visits).
  return <RecordFormBody key={params.toString()} />;
}

function RecordFormBody() {
  useRequirePatient();

  const router = useRouter();
  const params = useSearchParams();
  const db = useDb();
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
      : scheduledTestType(date, db.scheduleStart),
  );
  const [fields, setFields] = useState(() =>
    fieldsFor(db, date, meal, testType, isToday),
  );
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const existing = findReading(db, date, meal, testType);
  const threshold = DEFAULT_THRESHOLDS[testType];
  const value = Number(fields.value);
  const valid =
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
    setFields(fieldsFor(db, date, nextMeal, nextType, isToday));
  }

  const set = <K extends keyof Fields>(key: K, v: Fields[K]) =>
    setFields((f) => ({ ...f, [key]: v }));

  function close() {
    if (window.history.length > 1) router.back();
    else router.replace("/logbook");
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const room = MAX_FOOD_PHOTOS - fields.foodPhotos.length;
      const thumbs = await Promise.all(
        [...files].slice(0, room).map((f) => fileToThumbnail(f)),
      );
      setFields((f) => ({ ...f, foodPhotos: [...f.foodPhotos, ...thumbs] }));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid) return;
    saveReading({
      date,
      meal,
      testType,
      time: fields.time,
      value,
      food: fields.food.trim(),
      foodPhotos: fields.foodPhotos,
      note: fields.note.trim(),
    });
    close();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b land:static border-divider bg-surface px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-3 md:px-8 md:pt-[calc(20px+env(safe-area-inset-top))] md:pb-4">
        <div className="mx-auto flex max-w-[640px] items-center justify-between gap-2">
          <h1 className="text-[22px] font-bold text-ink md:text-[26px]">
            {existing ? "แก้ไขค่าน้ำตาล" : "บันทึกค่าน้ำตาล"}
          </h1>
          <button
            type="button"
            onClick={close}
            aria-label="ปิด"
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
              <p className="text-[13px] text-muted">วันที่กำลังจะกรอก</p>
              <p className="text-[17px] font-bold text-ink md:text-[18px] leading-snug">
                {formatFullDate(day)}
              </p>
            </div>
            {daysBetween(day, now) <= 1 ? (
              <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-[13px] font-bold text-on-primary">
                {isToday ? "วันนี้" : "เมื่อวาน"}
              </span>
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-[15px] font-semibold text-ink">มื้ออาหาร</p>
            <Segmented
              label="มื้ออาหาร"
              options={MEALS.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
              value={meal}
              onChange={(m) => selectSlot(m, testType)}
            />
          </div>

          <div>
            <p className="mb-2 text-[15px] font-semibold text-ink">
              ประเภทการตรวจ
            </p>
            <Segmented
              label="ประเภทการตรวจ"
              options={TEST_TYPES.map((t) => ({
                value: t,
                label: TEST_SHORT[t],
              }))}
              value={testType}
              onChange={(t) => selectSlot(meal, t)}
            />
          </div>

          <div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-4">
              <div>
                <Label htmlFor="time">เวลาที่ตรวจ</Label>
                <input
                  id="time"
                  type="time"
                  required
                  value={fields.time}
                  onChange={(e) => set("time", e.target.value)}
                  className={cx(
                    inputClass,
                    "h-14 px-2 text-center text-[17px] md:text-[18px]",
                  )}
                />
              </div>
              <div>
                <Label htmlFor="value">ค่าน้ำตาล</Label>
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
              {status === "ok" && "✓ อยู่ในเกณฑ์"}
              {status === "high" && "↑ สูงกว่าเกณฑ์"}
              {status === "low" && "↓ ต่ำกว่าเกณฑ์"}
              {status === null && `เกณฑ์ ${thresholdLabel(threshold)}`}
              {status !== null ? (
                <span className="ml-auto text-[13px] font-normal opacity-80">
                  เกณฑ์ {thresholdLabel(threshold)}
                </span>
              ) : null}
            </p>
            {fields.value !== "" && value > MAX_VALUE ? (
              <p className="mt-2 text-[13px] text-missed">
                ค่าเกิน {MAX_VALUE} โปรดตรวจสอบอีกครั้ง
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="food">อาหารมื้อนี้</Label>
            <textarea
              id="food"
              rows={3}
              placeholder="กินอะไรไปบ้าง"
              value={fields.food}
              onChange={(e) => set("food", e.target.value)}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
            {fields.foodPhotos.length ? (
              <ul className="mt-3 grid grid-cols-3 gap-2.5">
                {fields.foodPhotos.map((src, i) => (
                  <li
                    key={i}
                    className="relative aspect-square overflow-hidden rounded-[14px] bg-tint-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                    <img
                      src={src}
                      alt={`รูปอาหาร ${i + 1}`}
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          "foodPhotos",
                          fields.foodPhotos.filter((_, j) => j !== i),
                        )
                      }
                      aria-label={`ลบรูปอาหาร ${i + 1}`}
                      className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-[#6B4A5A]/85 text-white"
                    >
                      <CloseIcon size={16} strokeWidth={2.4} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {fields.foodPhotos.length < MAX_FOOD_PHOTOS ? (
              <label
                className={cx(
                  "mt-3 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-primary bg-tint-1/60 text-[15px] font-semibold text-accent transition hover:bg-tint-1",
                  busy && "pointer-events-none opacity-60",
                )}
              >
                <CameraIcon size={20} />
                {busy ? "กำลังเตรียมรูป…" : "ถ่ายรูปอาหาร"}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => addPhotos(e.target.files)}
                />
              </label>
            ) : null}
          </div>

          <div>
            <Label htmlFor="note">หมายเหตุเพิ่มเติม</Label>
            <textarea
              id="note"
              rows={2}
              placeholder="(ไม่บังคับ)"
              value={fields.note}
              onChange={(e) => set("note", e.target.value)}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto land:static border-t border-divider bg-surface/95 px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur md:px-8">
        <button
          type="submit"
          disabled={!valid || busy}
          className={cx(
            primaryButtonClass,
            "mx-auto h-[62px] max-w-[640px] flex-col gap-0",
          )}
        >
          <span>{existing ? "บันทึกการแก้ไข" : "บันทึก"}</span>
          <span className="text-[13px] font-normal">
            {formatShortDate(day)} · มื้อ{MEAL_LABEL[meal]} ·{" "}
            {TEST_TYPE_LABEL[testType]}
          </span>
        </button>
      </div>
    </form>
  );
}

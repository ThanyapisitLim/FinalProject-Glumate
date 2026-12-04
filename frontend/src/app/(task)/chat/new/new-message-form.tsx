"use client";

import { useRouter } from "next/navigation";
import { use, useRef, useState } from "react";
import { browser } from "react-dom";
import { CloseIcon, PlusIcon, SendIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import {
  FormError,
  Label,
  TextInput,
  inputClass,
  primaryButtonClass,
} from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAccount } from "@/lib/auth";
import { sendChatMessage } from "@/lib/chat";
import { cx } from "@/lib/format";
import { fileToThumbnail } from "@/lib/image";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

/** Photos from the library only — no camera, no glucose attachment (handoff §5 page 10). Same limit as the backend. */
const MAX_PHOTOS = 4;
// maxLength below: same limits as backend/src/utils/message-input.ts
/** Big enough to read a meter or a label, well under the backend's 2 MB per photo. */
const PHOTO_SIDE = 1600;
const WIDTH = "max-w-[640px]";

export function NewMessageForm() {
  use(browser("Drafts and photos stay on this device until sent."));
  useRequirePatient();
  const demo = useAccount()?.demo;

  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const canSend = (subject.trim() || body.trim()) && !busy && !sending;

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const room = MAX_PHOTOS - photos.length;
      const thumbs = await Promise.all(
        [...files].slice(0, room).map((f) => fileToThumbnail(f, PHOTO_SIDE, 0.82)),
      );
      setPhotos((p) => [...p, ...thumbs].slice(0, MAX_PHOTOS));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError("");
    try {
      await sendChatMessage({ subject: subject.trim(), body: body.trim(), photos }, demo);
    } catch (err) {
      // The draft stays so the patient can try again.
      setError(errorMessage(err));
      setSending(false);
      return;
    }
    // This screen stays mounted between visits — clear the draft so the next message starts empty.
    setSubject("");
    setBody("");
    setPhotos([]);
    setSending(false);
    router.replace("/chat");
  }

  const emptySlots = Math.max(0, MAX_PHOTOS - photos.length - 1);

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <PageHeader title={t("ข้อความใหม่")} backHref="/chat" width={WIDTH} />

      <div className="px-4 md:px-8">
        <div
          className={cx("mx-auto w-full space-y-6 pt-5 pb-6 md:pt-7", WIDTH)}
        >
          <div>
            <Label htmlFor="subject">{t("หัวเรื่อง")}</Label>
            <TextInput
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={255}
              placeholder={t("เช่น ค่าก่อนอาหารเช้ายังเกิน 95")}
              className="h-[52px]"
            />
          </div>
          <div>
            <Label htmlFor="body">{t("ข้อความ")}</Label>
            <textarea
              id="body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              placeholder={t("อยากถามคุณหมอเรื่องอะไรคะ")}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-[14px] font-semibold text-ink">{t("แนบรูป")}</p>
              <p className="text-[14px] text-muted" aria-live="polite">
                {photos.length}/{MAX_PHOTOS}
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {photos.map((src, i) => (
                <li
                  key={i}
                  className="relative aspect-square overflow-hidden rounded-[20px] bg-tint-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                  <img
                    src={src}
                    alt={t("รูปที่ {n}", { n: i + 1 })}
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((p) => p.filter((_, j) => j !== i))
                    }
                    aria-label={t("ลบรูปที่ {n}", { n: i + 1 })}
                    className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-[#6B4A5A]/85 text-white transition hover:bg-[#6B4A5A]"
                  >
                    <CloseIcon size={16} strokeWidth={2.4} />
                  </button>
                </li>
              ))}
              {photos.length < MAX_PHOTOS ? (
                <li>
                  <label
                    className={cx(
                      "flex aspect-square cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-primary bg-tint-1/70 text-center transition hover:bg-tint-1 focus-within:ring-[3px] focus-within:ring-accent/30",
                      busy && "pointer-events-none opacity-60",
                    )}
                  >
                    <span className="grid size-11 place-items-center rounded-full bg-primary text-on-primary">
                      <PlusIcon size={24} strokeWidth={2.2} />
                    </span>
                    <span className="px-2 text-[15px] font-bold text-accent">
                      {busy ? t("กำลังเตรียมรูป…") : t("เลือกรูปจากคลัง")}
                    </span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => addPhotos(e.target.files)}
                    />
                  </label>
                </li>
              ) : null}
              {Array.from({ length: emptySlots }, (_, i) => (
                <li
                  key={`empty-${i}`}
                  aria-hidden="true"
                  className="aspect-square rounded-[20px] border-[1.5px] border-dashed border-line"
                />
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto land:static bg-surface/95 px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur md:px-8">
        <div className={cx("mx-auto", WIDTH)}>
          <FormError message={error} />
        </div>
        <button
          type="submit"
          disabled={!canSend}
          className={cx(primaryButtonClass, "mx-auto", WIDTH)}
        >
          <SendIcon size={22} />
          {sending ? t("กำลังส่ง…") : t("ส่ง")}
        </button>
      </div>
    </form>
  );
}

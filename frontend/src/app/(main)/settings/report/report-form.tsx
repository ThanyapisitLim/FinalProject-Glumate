"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { CheckIcon } from "@/components/icons";
import { Checkbox, ChoiceButton, FormError, Label, inputClass, primaryButtonClass } from "@/components/ui";
import { errorMessage, postSupport, type SupportRequest } from "@/lib/api";
import { cx } from "@/lib/format";
import { t } from "@/lib/i18n";
import { useRequirePatient } from "@/lib/use-require-patient";
import { appInfo } from "../app-info";
import { SettingsPage } from "../settings-ui";

type Category = NonNullable<SupportRequest["category"]>;
const CATEGORIES: { value: Category; label: string }[] = [
  { value: "bug", label: t("แอปทำงานผิดปกติ") },
  { value: "wrong_data", label: t("ข้อมูลไม่ถูกต้อง") },
  { value: "login", label: t("เข้าสู่ระบบไม่ได้") },
  { value: "suggestion", label: t("ข้อเสนอแนะ") },
  { value: "other", label: t("อื่น ๆ") },
];

export function ReportForm() {
  use(browser("The report includes details from this browser."));
  useRequirePatient();
  const [category, setCategory] = useState<Category | null>(null);
  const [message, setMessage] = useState("");
  const [withDevice, setWithDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!category || !message.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await postSupport({ kind: "problem", category, message: message.trim(), appInfo: withDevice ? appInfo() : {} });
      setSent(true);
      setCategory(null);
      setMessage("");
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  if (sent) {
    return (
      <SettingsPage title={t("รายงานปัญหา")}>
        <div className="flex flex-col items-center rounded-[22px] bg-surface px-6 py-10 text-center shadow-card md:rounded-[24px]">
          <span className="grid size-14 place-items-center rounded-full bg-ok-bg text-ok">
            <CheckIcon size={28} strokeWidth={2.4} />
          </span>
          <p className="mt-4 text-[18px] font-bold text-ink">{t("ส่งรายงานแล้ว ขอบคุณค่ะ")}</p>
          <p className="mt-1 text-[15px] text-muted">{t("ทีมงานจะตรวจสอบ ถ้าเป็นเรื่องการรักษา ให้ถามคุณหมอในแชท")}</p>
          <button type="button" onClick={() => setSent(false)} className="mt-6 text-[15px] font-semibold text-accent">
            {t("ส่งอีกเรื่อง")}
          </button>
        </div>
      </SettingsPage>
    );
  }

  return (
    <SettingsPage title={t("รายงานปัญหา")}>
      <form onSubmit={handleSubmit} className="space-y-6 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
        <fieldset>
          <legend className="mb-2 text-[15px] font-semibold text-ink">{t("เรื่องอะไร")}</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {CATEGORIES.map((c) => (
              <ChoiceButton key={c.value} selected={category === c.value} onClick={() => setCategory(c.value)}>
                {c.label}
              </ChoiceButton>
            ))}
          </div>
        </fieldset>
        <div>
          <Label htmlFor="message">{t("เล่าปัญหาที่พบ")}</Label>
          <textarea
            id="message"
            rows={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t("เช่น กดบันทึกแล้วค่าไม่ขึ้นในตาราง เกิดตอนไหน ทำอะไรอยู่")}
            className={cx(inputClass, "h-auto resize-none py-3")}
          />
        </div>
        <Checkbox checked={withDevice} onChange={(e) => setWithDevice(e.target.checked)}>
          {t("แนบข้อมูลอุปกรณ์ (เวอร์ชันแอป เบราว์เซอร์ ขนาดจอ) ไม่มีข้อมูลสุขภาพ")}
        </Checkbox>
        <div>
          <FormError message={error} />
          <button type="submit" disabled={!category || !message.trim() || busy} className={primaryButtonClass}>
            {busy ? t("กำลังส่ง…") : t("ส่งรายงาน")}
          </button>
        </div>
      </form>
    </SettingsPage>
  );
}

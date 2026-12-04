"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { Checkbox, FormError, Label, inputClass } from "@/components/ui";
import { errorMessage, getSupportStatus, postSupport } from "@/lib/api";
import { cx, formatDateYear } from "@/lib/format";
import { t } from "@/lib/i18n";
import { useRequirePatient } from "@/lib/use-require-patient";
import { appInfo } from "../app-info";
import { SettingsPage } from "../settings-ui";

/** Sends a request to the clinic. Nothing is deleted here: medical records may have to be kept. */
export function DeleteAccountForm() {
  use(browser("The request is sent from the browser."));
  useRequirePatient();
  const [requestedAt, setRequestedAt] = useState<string | null>();
  const [reason, setReason] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getSupportStatus().then((s) => setRequestedAt(s.deleteRequestedAt), () => setRequestedAt(null));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!understood || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await postSupport({ kind: "delete_account", message: reason.trim(), appInfo: appInfo() });
      setRequestedAt(r.createdAt);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  if (requestedAt === undefined) return null;

  return (
    <SettingsPage title={t("ขอลบบัญชีและข้อมูล")}>
      <div className="space-y-3 rounded-[22px] bg-surface p-5 text-[16px] leading-relaxed text-body shadow-card md:rounded-[24px] md:p-6">
        <p>{t("คำขอจะส่งไปที่คลินิก เจ้าหน้าที่จะโทรยืนยันกับคุณก่อนดำเนินการ")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("เมื่อลบแล้ว คุณจะเข้าแอปไม่ได้ และทีมแพทย์จะไม่เห็นค่าที่บันทึกในแอป")}</li>
          <li>{t("ข้อมูลบางส่วนอาจต้องเก็บไว้ตามกฎหมายเกี่ยวกับเวชระเบียน คลินิกจะแจ้งให้ทราบ")}</li>
          <li>{t("การส่งคำขอนี้ถือเป็นการถอนความยินยอมการใช้ข้อมูลในแอป")}</li>
        </ul>
      </div>

      {requestedAt ? (
        <p className="rounded-2xl bg-notice-bg px-4 py-4 text-[15px] font-semibold text-notice">
          {t("ส่งคำขอแล้วเมื่อ {date} คลินิกจะติดต่อกลับ", { date: formatDateYear(new Date(requestedAt)) })}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
          <div>
            <Label htmlFor="reason">{t("เหตุผล (ไม่บังคับ)")}</Label>
            <textarea
              id="reason"
              rows={3}
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={cx(inputClass, "h-auto resize-none py-3")}
            />
          </div>
          <Checkbox checked={understood} onChange={(e) => setUnderstood(e.target.checked)}>
            {t("ฉันเข้าใจและต้องการขอลบบัญชี")}
          </Checkbox>
          <div>
            <FormError message={error} />
            <button
              type="submit"
              disabled={!understood || busy}
              className="flex h-[54px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-high bg-surface text-[17px] font-bold text-high transition hover:bg-high-bg disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-high/30 focus-visible:outline-none"
            >
              {busy ? t("กำลังส่ง…") : t("ส่งคำขอลบบัญชี")}
            </button>
          </div>
        </form>
      )}
    </SettingsPage>
  );
}

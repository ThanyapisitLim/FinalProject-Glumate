"use client";

import { use } from "react";
import { browser } from "react-dom";
import { AlertIcon, PhoneIcon } from "@/components/icons";
import { formatPhone } from "@/lib/format";
import { lang, t } from "@/lib/i18n";
import { EMERGENCY } from "../content";
import { SettingsPage } from "../settings-ui";

/** Set at build time when the hospital gives a number; hidden until then. */
const CLINIC_PHONE = process.env.NEXT_PUBLIC_CLINIC_PHONE ?? "";

export function EmergencyView() {
  use(browser("The language is chosen in the browser."));
  return (
    <SettingsPage title={t("ติดต่อฉุกเฉิน")}>
      <a
        href="tel:1669"
        className="flex items-center gap-4 rounded-[22px] bg-[#C62828] p-5 text-white shadow-card transition hover:bg-[#B71C1C] focus-visible:ring-[3px] focus-visible:ring-[#C62828]/40 focus-visible:outline-none md:rounded-[24px]"
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white/20">
          <PhoneIcon size={28} />
        </span>
        <span>
          <span className="block text-[26px] leading-tight font-bold">{t("โทร 1669")}</span>
          <span className="block text-[15px] text-white/90">{t("หน่วยแพทย์ฉุกเฉิน ฟรี 24 ชั่วโมง")}</span>
        </span>
      </a>

      {CLINIC_PHONE ? (
        <a
          href={`tel:${CLINIC_PHONE}`}
          className="flex items-center gap-4 rounded-[22px] bg-surface p-4 shadow-card md:rounded-[24px] md:px-6"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint-3 text-accent">
            <PhoneIcon size={21} />
          </span>
          <span className="flex-1">
            <span className="block text-[16px] font-bold text-ink">{t("คลินิกฝากครรภ์")}</span>
            <span className="block text-[14px] text-muted">{formatPhone(CLINIC_PHONE)}</span>
          </span>
        </a>
      ) : null}

      <section className="rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
        <h2 className="flex items-center gap-2 text-[18px] font-bold text-ink">
          <AlertIcon size={22} className="text-[#C62828]" />
          {t("ไปโรงพยาบาลทันทีเมื่อมีอาการเหล่านี้")}
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[16px] text-body">
          {EMERGENCY[lang].map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <p className="rounded-2xl bg-tint-1 px-4 py-3 text-[15px] text-body">
        {t("แชทกับคุณหมอตอบในเวลาทำการ ไม่ใช่ช่องทางฉุกเฉิน")}
      </p>
    </SettingsPage>
  );
}

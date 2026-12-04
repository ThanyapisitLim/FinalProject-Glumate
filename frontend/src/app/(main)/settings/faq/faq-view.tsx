"use client";

import { use } from "react";
import { browser } from "react-dom";
import { ChevronRightIcon } from "@/components/icons";
import { lang, t } from "@/lib/i18n";
import { FAQ } from "../content";
import { SettingsPage } from "../settings-ui";

export function FaqView() {
  use(browser("The language is chosen in the browser."));
  return (
    <SettingsPage title={t("คำถามที่พบบ่อย")}>
      <div className="divide-y divide-divider overflow-hidden rounded-[22px] bg-surface shadow-card md:rounded-[24px]">
        {FAQ[lang].map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-3 px-4 py-3 text-[16px] font-bold text-ink md:px-6 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{q}</span>
              <ChevronRightIcon size={20} className="shrink-0 text-muted transition group-open:rotate-90" />
            </summary>
            <p className="px-4 pb-4 text-[15px] leading-relaxed text-body md:px-6">{a}</p>
          </details>
        ))}
      </div>
      <p className="px-1 text-center text-[14px] text-muted">
        {t("ไม่พบคำตอบ? ถามคุณหมอในแชท หรือรายงานปัญหาการใช้งาน")}
      </p>
    </SettingsPage>
  );
}

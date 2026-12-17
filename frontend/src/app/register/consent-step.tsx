"use client";

import { useState } from "react";
import { ConsentSheet } from "@/components/consent-sheet";
import { ChevronLeftIcon } from "@/components/icons";
import { Checkbox, ChoiceButton, FormError, primaryButtonClass } from "@/components/ui";
import { CONSENT } from "@/lib/consent";
import { lang, t } from "@/lib/i18n";

/**
 * Second step of registration: the research information sheet. The patient ticks all three
 * statements and answers the future-use question, then confirming saves the profile.
 */
export function ConsentStep({
  submitting,
  error,
  onBack,
  onConfirm,
}: {
  submitting: boolean;
  error: string;
  onBack: () => void;
  onConfirm: (futureResearchConsent: boolean) => void;
}) {
  const text = CONSENT[lang];
  const [agreed, setAgreed] = useState([false, false, false]);
  const [future, setFuture] = useState<boolean | null>(null);
  const ready = agreed.every(Boolean) && future !== null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !submitting) onConfirm(future);
      }}
      className="flex flex-1 flex-col"
    >
      <header className="sticky top-0 z-10 border-b land:static border-divider bg-surface px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-3 md:px-8 md:pb-4">
        <div className="mx-auto flex max-w-[800px] items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            aria-label={t("ย้อนกลับ")}
            className="-ml-1 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
          >
            <ChevronLeftIcon size={24} strokeWidth={2.2} />
          </button>
          <h1 className="text-[22px] font-bold text-ink md:text-[26px]">{t("ยินยอมเข้าร่วมโครงการ")}</h1>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[800px] space-y-3.5 px-4 pt-4 md:space-y-5 md:px-8 md:pt-6">
        <ConsentSheet />

        <section className="space-y-3 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
          <h2 className="text-[17px] font-bold text-ink">{text.agreeTitle}</h2>
          <p className="text-[14px] text-muted">{text.agreePrompt}</p>
          {text.agree.map((statement, i) => (
            <Checkbox
              key={statement}
              required
              checked={agreed[i]}
              onChange={(e) => setAgreed((a) => a.map((v, j) => (j === i ? e.target.checked : v)))}
            >
              {statement}
            </Checkbox>
          ))}
        </section>

        <section className="space-y-3 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
          <h2 id="future-title" className="text-[17px] font-bold text-ink">
            {text.futureTitle}
          </h2>
          <div role="radiogroup" aria-labelledby="future-title" aria-required="true" className="grid gap-2.5">
            <ChoiceButton
              selected={future === true}
              onClick={() => setFuture(true)}
              className="w-full py-3 text-left leading-relaxed"
            >
              {text.futureYes}
            </ChoiceButton>
            <ChoiceButton
              selected={future === false}
              onClick={() => setFuture(false)}
              className="w-full py-3 text-left leading-relaxed"
            >
              {text.futureNo}
            </ChoiceButton>
          </div>
          <p className="text-[14px] text-muted">{text.futureNote}</p>
        </section>
      </div>

      <div className="mx-auto w-full max-w-[800px] px-4 pt-5 pb-[calc(24px+env(safe-area-inset-bottom))] md:px-8 md:pt-7 md:pb-12">
        <p className="mb-4 px-1 text-[14px] text-body">{text.confirmNote}</p>
        <FormError message={error} />
        <button type="submit" disabled={!ready || submitting} className={primaryButtonClass}>
          {t("ยืนยันและเริ่มใช้งาน")}
        </button>
      </div>
    </form>
  );
}

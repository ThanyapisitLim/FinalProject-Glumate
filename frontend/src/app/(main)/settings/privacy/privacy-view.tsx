"use client";

import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { ConsentSheet } from "@/components/consent-sheet";
import { CheckIcon } from "@/components/icons";
import { getMe } from "@/lib/api";
import { CONSENT } from "@/lib/consent";
import { formatDateYear } from "@/lib/format";
import { lang, t } from "@/lib/i18n";
import { useRequirePatient } from "@/lib/use-require-patient";
import { SettingsPage } from "../settings-ui";

/**
 * The research information sheet the patient agreed to when registering, with what they agreed to.
 * Nothing to tick here: the boxes were ticked on the consent page, so they show as done.
 */
export function PrivacyView() {
  use(browser("The session is loaded in the browser and kept in memory."));
  const { patient } = useRequirePatient();
  const text = CONSENT[lang];
  // undefined while loading; null when the account was made before the question was asked
  const [future, setFuture] = useState<boolean | null>();

  useEffect(() => {
    getMe().then(
      (me) => setFuture(me.futureResearchConsent),
      () => setFuture(null),
    );
  }, []);

  return (
    <SettingsPage title={t("นโยบายความเป็นส่วนตัว")}>
      <ConsentSheet />

      <section className="space-y-3 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
        <h2 className="text-[17px] font-bold text-ink">{text.agreeTitle}</h2>
        {patient.consentAt ? (
          <p className="text-[14px] text-muted">
            {t("ให้ความยินยอมเมื่อ {date}", { date: formatDateYear(new Date(patient.consentAt)) })}
          </p>
        ) : null}
        <ul className="space-y-2">
          {text.agree.map((statement) => (
            <Agreed key={statement}>{statement}</Agreed>
          ))}
        </ul>
      </section>

      {future === true || future === false ? (
        <section className="space-y-3 rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
          <h2 className="text-[17px] font-bold text-ink">{text.futureTitle}</h2>
          <ul>
            <Agreed>{future ? text.futureYes : text.futureNo}</Agreed>
          </ul>
          <p className="text-[14px] text-muted">{text.futureNote}</p>
        </section>
      ) : null}
    </SettingsPage>
  );
}

/** A statement the patient already ticked: a filled box, not a control. */
function Agreed({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-1">
      <span className="mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-md bg-accent text-white">
        <CheckIcon size={16} strokeWidth={3} />
      </span>
      <span className="text-[14px] leading-relaxed text-body">{children}</span>
    </li>
  );
}

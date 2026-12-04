"use client";

import Link from "next/link";
import { use, useEffect } from "react";
import { browser } from "react-dom";
import { ChevronRightIcon, SyringeIcon } from "@/components/icons";
import { CONTENT_WIDTH } from "@/components/ui";
import { cx, formatDateYear } from "@/lib/format";
import { usePrescriptions } from "@/lib/prescriptions";
import { setMedsSeen } from "@/lib/storage";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

export function MedsView() {
  use(browser("Prescriptions are loaded in the browser and kept in memory."));
  const { id } = useRequirePatient();
  // Newest first, no comparison with the previous order and no "injected" tracking (handoff §5 page 8).
  const prescriptions = usePrescriptions();

  useEffect(() => {
    setMedsSeen(id);
  }, [id]);

  return (
    <div
      className={cx(
        CONTENT_WIDTH,
        "px-4 pt-[calc(28px+env(safe-area-inset-top))] md:px-8 md:pt-[calc(40px+env(safe-area-inset-top))]",
      )}
    >
      <h1 className="px-1 text-[26px] font-bold text-ink md:text-[30px]">
        {t("ยาจากคุณหมอ")}
      </h1>

      {prescriptions.length === 0 ? (
        <p className="mt-5 rounded-[22px] bg-surface px-5 py-10 text-center text-[16px] text-muted shadow-card">
          {t("ยังไม่มีคำสั่งยา")}
        </p>
      ) : null}

      <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 md:mt-6 md:gap-5 lg:grid-cols-2 lg:items-start">
        {prescriptions.map((rx) => (
          <li key={rx.id}>
            <Link
              href={`/meds/${rx.id}`}
              className="block rounded-[22px] bg-surface p-4 shadow-card transition hover:shadow-[0_6px_22px_rgba(120,40,80,0.10)] focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none md:rounded-[24px] md:p-5"
            >
              <div className="flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="text-[18px] font-bold text-ink md:text-[19px]">
                    {formatDateYear(rx.prescribedAt)}
                  </p>
                  <p className="mt-0.5 text-[15px] text-muted">{rx.doctor}</p>
                </div>
                <ChevronRightIcon size={22} className="shrink-0 text-muted" />
              </div>
              <ul className="mt-3 space-y-2">
                {rx.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 rounded-[16px] bg-tint-1/70 px-3 py-3 md:gap-4 md:px-4"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint-3 text-accent">
                      <SyringeIcon size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold text-ink">
                        {item.insulin}
                      </span>
                      <span className="block truncate text-[14px] text-muted">
                        {item.injectTime}
                      </span>
                    </span>
                    <span className="shrink-0 text-accent">
                      <span className="text-[22px] font-bold">
                        {item.doseUnits}
                      </span>
                      <span className="ml-1 text-[14px] font-semibold">
                        {t("ยูนิต")}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

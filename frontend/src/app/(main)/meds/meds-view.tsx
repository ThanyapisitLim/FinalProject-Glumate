"use client";

import Link from "next/link";
import { use, useEffect } from "react";
import { browser } from "react-dom";
import { ChevronRightIcon, SyringeIcon } from "@/components/icons";
import { RxChangeBadges } from "@/components/rx-change-badge";
import { CONTENT_WIDTH } from "@/components/ui";
import { cx, formatDateYear } from "@/lib/format";
import { prescriptionChanges } from "@/lib/prescription-changes";
import { usePrescriptions } from "@/lib/prescriptions";
import { setMedsSeen } from "@/lib/storage";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

export function MedsView() {
  use(browser("Prescriptions are loaded in the browser and kept in memory."));
  const { id } = useRequirePatient();
  // Newest first. Each insulin says what changed since the order before, so the patient knows what to do
  // differently; there is still no "injected" tracking (handoff §5 page 8).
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
        {prescriptions.map((rx, n) => (
          <li key={rx.id} className="animate-rise" style={{ animationDelay: `${Math.min(n, 5) * 70}ms` }}>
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
                {prescriptionChanges(rx.items, prescriptions[n + 1]?.items).map((c, i) => {
                  const stopped = c.status === "stopped";
                  return (
                    <li
                      key={i}
                      className={cx(
                        "flex items-center gap-3 rounded-[16px] px-3 py-3 md:gap-4 md:px-4",
                        stopped ? "bg-missed-bg/40" : "bg-tint-1/70",
                      )}
                    >
                      <span
                        className={cx(
                          "grid size-10 shrink-0 place-items-center rounded-xl",
                          stopped ? "bg-white/70 text-muted" : "bg-tint-3 text-accent",
                        )}
                      >
                        <SyringeIcon size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cx("block truncate text-[16px] font-bold", stopped ? "text-muted line-through" : "text-ink")}
                        >
                          {c.item.insulin}
                        </span>
                        <span className="block truncate text-[14px] text-muted">{c.item.injectTime}</span>
                        <RxChangeBadges change={c} className="mt-1.5" />
                      </span>
                      <span className={cx("shrink-0", stopped ? "text-muted line-through" : "text-accent")}>
                        <span className="text-[22px] font-bold">{c.item.doseUnits}</span>
                        <span className="ml-1 text-[14px] font-semibold">{t("ยูนิต")}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

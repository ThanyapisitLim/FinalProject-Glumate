"use client";

import Link from "next/link";
import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon } from "@/components/icons";
import { RxChangeBadges } from "@/components/rx-change-badge";
import { CONTENT_WIDTH } from "@/components/ui";
import { cx, formatDateYear } from "@/lib/format";
import { prescriptionChanges } from "@/lib/prescription-changes";
import { usePrescriptions } from "@/lib/prescriptions";
import { useRequirePatient } from "@/lib/use-require-patient";
import { t } from "@/lib/i18n";

export function PrescriptionDetail({ params }: { params: Promise<{ id: string }> }) {
  use(browser("Prescriptions are loaded in the browser and kept in memory."));
  useRequirePatient();
  const { id } = use(params);
  const prescriptions = usePrescriptions();
  const index = prescriptions.findIndex((p) => p.id === id);
  const rx = index >= 0 ? prescriptions[index] : undefined;

  if (!rx) {
    return (
      <div className={cx(CONTENT_WIDTH, "px-4 pt-16 text-center md:px-8")}>
        <p className="text-[17px] font-semibold text-ink">{t("ไม่พบคำสั่งยานี้")}</p>
        <Link href="/meds" className="mt-4 inline-block font-semibold text-accent underline-offset-4 hover:underline">
          {t("กลับไปหน้ายา")}
        </Link>
      </div>
    );
  }

  const changes = prescriptionChanges(rx.items, prescriptions[index + 1]?.items);
  const current = changes.filter((c) => c.status !== "stopped").map((change) => ({ item: change.item, change }));
  const stopped = changes.filter((c) => c.status === "stopped").map((change) => ({ item: change.item }));

  return (
    <>
      <header className="rounded-b-[28px] bg-primary-surface pt-[calc(12px+env(safe-area-inset-top))] pb-[64px] md:rounded-b-[36px] md:pt-[calc(24px+env(safe-area-inset-top))] md:pb-[80px]">
        <div className={cx(CONTENT_WIDTH, "px-4 md:px-8")}>
          <Link
            href="/meds"
            aria-label={t("กลับไปหน้ายา")}
            className="-ml-2 grid size-11 place-items-center rounded-full text-on-primary hover:bg-white/40"
          >
            <ChevronLeftIcon size={24} strokeWidth={2.2} />
          </Link>
          <p className="mt-3 px-1 text-[15px] text-on-primary/80">{t("คำสั่งยา")} · {rx.doctor}</p>
          <h1 className="px-1 text-[30px] font-bold text-on-primary md:text-[34px]">
            {formatDateYear(rx.prescribedAt)}
          </h1>
        </div>
      </header>

      <div className={cx(CONTENT_WIDTH, "relative -mt-[44px] space-y-4 px-4 md:-mt-[56px] md:space-y-5 md:px-8")}>
        <ul className="grid gap-4 md:gap-5 lg:grid-cols-2">
          {current.map(({ item, change }, i) => (
            <li key={i} className="rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[19px] font-bold text-ink md:text-[20px]">{item.insulin}</h2>
                  <p className="mt-0.5 text-[15px] text-muted">{item.kind}</p>
                  <RxChangeBadges change={change} className="mt-2" />
                </div>
                <p className="shrink-0 leading-none text-accent">
                  <span className="text-[40px] font-bold">{item.doseUnits}</span>
                  <span className="ml-1.5 text-[16px] font-semibold">{t("ยูนิต")}</span>
                </p>
              </div>
              <dl className="mt-4 divide-y divide-divider">
                <Row label={t("เวลาที่ต้องฉีด")} value={item.injectTime} />
                <Row label={t("ตำแหน่งฉีด")} value={item.injectSite || "–"} />
              </dl>
            </li>
          ))}
        </ul>

        {stopped.length ? (
          <section className="rounded-[22px] bg-surface p-5 shadow-card md:rounded-[24px] md:p-6">
            <h2 className="text-[17px] font-bold text-missed">{t("ยาที่หยุดแล้ว")}</h2>
            <p className="mt-0.5 text-[14px] text-muted">{t("ไม่ต้องฉีดยาเหล่านี้แล้ว")}</p>
            <ul className="mt-3 divide-y divide-divider">
              {stopped.map(({ item }, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-3 text-muted">
                  <span className="min-w-0">
                    <span className="block font-bold line-through">{item.insulin}</span>
                    <span className="block text-[14px]">{item.injectTime}</span>
                  </span>
                  <span className="shrink-0 line-through">
                    {item.doseUnits} {t("ยูนิต")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <dl className="divide-y divide-divider rounded-[22px] bg-surface px-5 shadow-card md:rounded-[24px] md:px-6">
          <Row label={t("แพทย์ปรับขนาดยา")} value={formatDateYear(rx.prescribedAt)} />
          <Row
            label={t("เริ่มใช้แผนการรักษา")}
            value={<span className="text-accent">{formatDateYear(rx.effectiveFrom)}</span>}
          />
        </dl>

        {rx.note ? (
          <p className="rounded-[20px] bg-tint-3 px-5 py-4 text-[16px] text-body">
            <strong className="font-bold text-ink">{t("หมายเหตุ:")}</strong> {rx.note}
          </p>
        ) : null}
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd className="text-right text-[16px] font-bold text-ink">{value}</dd>
    </div>
  );
}

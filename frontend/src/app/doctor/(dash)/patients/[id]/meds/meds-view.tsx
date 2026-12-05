"use client";

import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle, primaryBtn } from "@/components/doctor/ui";
import { ChangeLegend, RxChangeList } from "@/components/doctor/rx-changes";
import { rxChanges } from "@/lib/doctor/derive";
import { clockText } from "@/lib/doctor/dates";
import { cx, formatDateYear, formatMonthShort, fromIsoDate, YEAR_OFFSET } from "@/lib/format";

export function MedsView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  const list = p.prescriptions;

  return (
    <>
      <PageTitle
        title="ประวัติยา"
        subtitle={`คำสั่งยา ${list.length} ครั้ง · ล่าสุดอยู่บนสุด · แก้ไขหรือลบไม่ได้`}
        action={
          <Link href={`/doctor/patients/${p.id}/meds/new`} className={primaryBtn}>
            <PlusIcon size={22} strokeWidth={2.4} />
            สั่งยาใหม่
          </Link>
        }
      />
      {list.length === 0 ? (
        <Card className="p-10 text-center text-[16px] text-muted">ยังไม่มีคำสั่งยา (คุมอาหาร)</Card>
      ) : (
        <Card className="overflow-hidden">
          <ol>
            {list.map((rx, i) => {
              const at = fromIsoDate(rx.prescribedAt);
              const changes = rxChanges(rx, list[i + 1]);
              return (
                <li
                  key={rx.id}
                  className={cx("flex flex-col gap-5 border-b border-divider p-5 last:border-0 md:flex-row md:p-8", i === 0 && "bg-tint-1/60")}
                >
                  <div className="flex shrink-0 flex-row items-center gap-3 md:w-[100px] md:flex-col">
                    <div
                      className={cx(
                        "grid size-[92px] place-items-center rounded-[18px] text-center",
                        i === 0 ? "bg-tint-3 text-accent" : "bg-tint-2 text-on-primary",
                      )}
                    >
                      <div>
                        <p className="text-[15px] font-bold">{formatMonthShort(at)}</p>
                        <p className="text-[32px] leading-none font-bold">{at.getDate()}</p>
                        <p className="text-[14px]">{at.getFullYear() + YEAR_OFFSET}</p>
                      </div>
                    </div>
                    <p className="text-[15px] text-muted">{clockText(new Date(rx.createdAt))}</p>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h2 className="flex items-center gap-3 text-[20px] font-bold text-ink">
                        คำสั่งยาวันที่ {formatDateYear(at)}
                        {i === 0 ? (
                          <span className="rounded-full bg-primary px-3 py-1 text-[14px] text-on-primary">ล่าสุด</span>
                        ) : null}
                      </h2>
                      <p className="text-right text-[15px] text-muted">
                        สั่งโดย <b className="text-ink">{rx.doctor}</b>
                        <br />
                        เริ่มใช้ <b className="text-ink">{formatDateYear(fromIsoDate(rx.effectiveFrom))}</b>
                      </p>
                    </div>
                    <div className="mt-3 max-w-[760px]">
                      <RxChangeList changes={changes} />
                    </div>
                    {rx.note ? (
                      <p className="mt-3 inline-block rounded-[12px] bg-tint-1 px-4 py-2 text-[16px] text-body">
                        หมายเหตุถึงผู้ป่วย: {rx.note}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      )}
      <div className="mt-5">
        <ChangeLegend />
      </div>
    </>
  );
}

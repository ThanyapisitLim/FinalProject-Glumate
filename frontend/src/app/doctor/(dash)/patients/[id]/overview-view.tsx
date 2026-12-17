"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { AvgValue } from "@/components/doctor/avg-value";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle } from "@/components/doctor/ui";
import type { DoctorPatient } from "@/lib/doctor/data";
import {
  DIABETES_CHIP,
  TEST_TYPES,
  TYPE_LABEL,
  bmiOf,
  gaText,
  thresholdText,
  unreadCount,
  weekStats,
} from "@/lib/doctor/derive";
import { whenText } from "@/lib/doctor/dates";
import { formatDateYear, fromIsoDate } from "@/lib/format";
import { useNow } from "@/lib/use-now";

export function OverviewView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  const now = new Date(useNow(60_000));
  if (!p) return <PatientNotFound />;
  const base = `/doctor/patients/${p.id}`;
  const ga = gaText(p.edd, now);
  const bmi = bmiOf(p);
  const date = (iso: string | null) => (iso ? formatDateYear(fromIsoDate(iso)) : "–");

  return (
    <>
      <PageTitle title="ภาพรวม" />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
        <Fact label="อายุครรภ์" value={ga ? `${ga} สัปดาห์` : "–"} />
        <Fact label="EDD" value={date(p.edd)} />
        <Fact
          label="น้ำหนักก่อนตั้งครรภ์"
          value={p.prepregWeightKg ? `${p.prepregWeightKg} กก.` : "–"}
          note={bmi ? `BMI ${bmi}` : undefined}
        />
        <Fact label="ประเภทเบาหวาน" value={p.diabetesType ? DIABETES_CHIP[p.diabetesType].label : "–"} />
        <Fact label="วันที่วินิจฉัย" value={date(p.diagnosedAt)} />
      </div>

      <Glucose7Days patient={p} now={now} />

      <LatestMessage patient={p} now={now} base={base} />

      <Regimen patient={p} base={base} />
    </>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="px-4 py-5 xl:px-5">
      <p className="text-[15px] text-muted">{label}</p>
      <p className="mt-2 text-[22px] leading-tight font-bold whitespace-nowrap text-ink">{value}</p>
      {note ? <p className="mt-2 text-[13px] text-muted">{note}</p> : null}
    </Card>
  );
}

function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-[22px] font-bold text-ink">{title}</h2>
      {children}
    </div>
  );
}

function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-[16px] font-bold text-accent hover:text-accent-hover">
      {children}
      <ArrowRightIcon size={18} strokeWidth={2.2} />
    </Link>
  );
}

function Glucose7Days({ patient: p, now }: { patient: DoctorPatient; now: Date }) {
  return (
    <Card className="mt-6 p-5 md:p-7">
      <SectionHead title="ระดับน้ำตาล 7 วันล่าสุด" />
      <div className="grid gap-4 lg:grid-cols-3">
        {TEST_TYPES.map((type) => {
          const s = weekStats(p, type, now);
          return (
            <div key={type} className="rounded-[18px] border-[1.5px] border-divider p-4 xl:p-5">
              <p className="text-[17px] font-bold whitespace-nowrap text-ink">{TYPE_LABEL[type]}</p>
              <p className="text-[14px] text-muted">เป้า {thresholdText(p.thresholds[type])}</p>
              <p className="mt-4 text-[14px] text-muted">ค่าเฉลี่ย</p>
              <AvgValue avg={s.avg} threshold={p.thresholds[type]} count={s.count} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function LatestMessage({ patient: p, now, base }: { patient: DoctorPatient; now: Date; base: string }) {
  const unread = unreadCount(p);
  const last = p.messages.findLast((m) => m.sender === "patient");
  return (
    <Card className="mt-6 p-5 md:p-7">
      <SectionHead title="ข้อความจากผู้ป่วย">
        {unread ? (
          <span className="rounded-full bg-missed px-3 py-1 text-[14px] font-bold text-white">ใหม่ {unread}</span>
        ) : null}
      </SectionHead>
      {last ? (
        <>
          <p className="text-[18px] font-bold text-ink">{last.subject}</p>
          <p className="mt-3 text-[16px] text-body">{last.body}</p>
          <p className="mt-3 text-[15px] text-muted">
            {whenText(new Date(last.at), now)}
            {last.photos.length ? ` · แนบรูป ${last.photos.length}` : ""}
          </p>
          <div className="mt-4">
            <ArrowLink href={`${base}/chat`}>{unread ? "ตอบกลับ" : "ดูบทสนทนา"}</ArrowLink>
          </div>
        </>
      ) : (
        <p className="text-[16px] text-muted">ยังไม่มีข้อความ</p>
      )}
    </Card>
  );
}

function Regimen({ patient: p, base }: { patient: DoctorPatient; base: string }) {
  const rx = p.prescriptions[0];
  return (
    <Card className="mt-6 p-5 md:p-7">
      <SectionHead title="Insulin regimen ปัจจุบัน">
        <div className="flex items-center gap-5">
          {rx ? (
            <span className="text-[15px] text-muted">ใช้ตั้งแต่ {formatDateYear(fromIsoDate(rx.effectiveFrom))}</span>
          ) : null}
          <ArrowLink href={`${base}/meds`}>ประวัติยา</ArrowLink>
        </div>
      </SectionHead>
      {rx?.items.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {rx.items.map((i, n) => (
            // The same insulin can be given twice at one time, so the position keeps keys unique.
            <div key={`${n}-${i.insulin}-${i.injectTime}`} className="flex items-center justify-between rounded-[16px] bg-tint-1 px-5 py-4">
              <div>
                <p className="text-[17px] font-bold text-ink">
                  {i.insulin}
                  {i.kind ? ` (${i.kind.split(" · ")[0].replace("Regular insulin", "RI")})` : ""}
                </p>
                <p className="mt-1 text-[15px] text-muted">{i.injectTime}</p>
              </div>
              <p className="text-accent">
                <span className="text-[28px] font-bold">{i.doseUnits}</span> <span className="text-[14px] font-bold">ยูนิต</span>
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[16px] text-muted">ไม่ได้ใช้ยา (คุมอาหาร)</p>
      )}
    </Card>
  );
}

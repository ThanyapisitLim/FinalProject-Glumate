"use client";

import type { ReactNode } from "react";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle, Pill } from "@/components/doctor/ui";
import { DIABETES_CHIP, ageOf, bmiOf, fullName, gaText } from "@/lib/doctor/derive";
import { formatDateYear, formatPhone, fromIsoDate } from "@/lib/format";
import { TREATMENT_PLANS, comorbidityLabels } from "@/lib/patient";
import { useNow } from "@/lib/use-now";

const dash = <span className="text-muted">–</span>;
const date = (iso: string | null) => (iso ? formatDateYear(fromIsoDate(iso)) : dash);
const timestamp = (iso: string | null) => (iso ? formatDateYear(new Date(iso)) : dash);
const labels = (values: string[], options: readonly { value: string; label: string }[]) =>
  values.length ? values.map((v) => options.find((o) => o.value === v)?.label ?? v).join(", ") : dash;

/** Everything the patient filled in at registration, plus account status. Read-only. */
export function InfoView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  const now = new Date(useNow(60_000));
  if (!p) return <PatientNotFound />;
  const age = ageOf(p, now);
  const ga = gaText(p.edd, now);
  const bmi = bmiOf(p);

  return (
    <>
      <PageTitle title="ข้อมูลผู้ป่วย" subtitle={p.registeredAt ? undefined : "ผู้ป่วยยังไม่ได้ลงทะเบียนในแอป"} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="ข้อมูลทั่วไป">
          <Item label="HN">{p.hn}</Item>
          <Item label="ชื่อ-นามสกุล">{p.firstName || p.lastName ? fullName(p) : dash}</Item>
          <Item label="เบอร์มือถือ">{formatPhone(p.phone)}</Item>
          <Item label="วันเกิด">
            {date(p.birthDate)}
            {age !== null ? <span className="text-muted"> · {age} ปี</span> : null}
          </Item>
        </Section>

        <Section title="การตั้งครรภ์">
          <Item label="กำหนดคลอด (EDD)">{date(p.edd)}</Item>
          <Item label="อายุครรภ์">{ga ? `${ga} สัปดาห์` : dash}</Item>
          <Item label="น้ำหนักก่อนตั้งครรภ์">{p.prepregWeightKg ? `${p.prepregWeightKg} กก.` : dash}</Item>
          <Item label="ส่วนสูง">{p.heightCm ? `${p.heightCm} ซม.` : dash}</Item>
          <Item label="BMI">{bmi ?? dash}</Item>
        </Section>

        <Section title="เบาหวานและการรักษา">
          <Item label="ประเภทเบาหวาน">{p.diabetesType ? DIABETES_CHIP[p.diabetesType].label : dash}</Item>
          <Item label="วันที่วินิจฉัย">{date(p.diagnosedAt)}</Item>
          <Item label="โรคร่วม">
            {p.comorbidities.length ? comorbidityLabels(p.comorbidities, p.comorbidityOther).join(", ") : dash}
          </Item>
          <Item label="แพ้ยา">{p.drugAllergies || dash}</Item>
          <Item label="แผนการรักษา">{labels(p.treatmentPlans, TREATMENT_PLANS)}</Item>
        </Section>

        <Section title="บัญชีในแอป">
          <Item label="สถานะ">
            {p.disabled ? (
              <Pill className="bg-tint-2 text-muted">ปิดใช้งาน</Pill>
            ) : (
              <Pill className="bg-ok-bg text-ok">ใช้งาน</Pill>
            )}
          </Item>
          <Item label="ลงทะเบียนเมื่อ">{timestamp(p.registeredAt)}</Item>
          <Item label="ยินยอมเข้าร่วมโครงการ">{timestamp(p.consentAt)}</Item>
          <Item label="ใช้ข้อมูลเพื่อการศึกษาในอนาคต">
            {p.futureResearchConsent === null ? dash : p.futureResearchConsent ? "ยินยอม" : "ไม่ยินยอม"}
          </Item>
          <Item label="เชื่อม LINE เมื่อ">{timestamp(p.lineLinkedAt)}</Item>
        </Section>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="mb-2 text-[20px] font-bold text-ink">{title}</h2>
      <dl className="divide-y divide-divider">{children}</dl>
    </Card>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-3 text-[16px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-bold break-words text-ink">{children}</dd>
    </div>
  );
}

/**
 * Export of the doctor's patients (หน้าผู้ป่วยทั้งหมด): one CSV per table in a ZIP. Patient and treatment data
 * only, nothing about using the app (OTP, chat, account status, LINE, consent). UTF-8 with a BOM so Excel
 * shows Thai; dates as YYYY-MM-DD so spreadsheets read them as dates.
 */
import type { Profile } from "../api";
import { ageInYears, calcBmi, formatPhone, fromIsoDate, toIsoDate } from "../format";
import { TREATMENT_PLANS, comorbidityLabels } from "../patient";
import { zip } from "../zip";
import type { ApiExport } from "./api";
import { DIABETES_CHIP, MEAL_LABEL, TYPE_LABEL, gaText } from "./derive";

type Cell = string | number | null;
type Column<T> = [label: string, value: (row: T) => Cell];

/**
 * Quotes a value when needed. A cell that starts with = + - @ (or a tab / CR) would run as a formula
 * in Excel; names, food and notes are typed by patients, so those get a leading ' to stay plain text.
 */
function cell(value: Cell) {
  if (value === null) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function csv<T>(columns: Column<T>[], rows: T[]) {
  const lines = [columns.map(([label]) => cell(label)).join(","), ...rows.map((r) => columns.map(([, v]) => cell(v(r))).join(","))];
  return `﻿${lines.join("\r\n")}\r\n`;
}

const labels = (values: string[], options: readonly { value: string; label: string }[]) =>
  values.length ? values.map((v) => options.find((o) => o.value === v)?.label ?? v).join(", ") : null;

/** ISO timestamp → local "YYYY-MM-DD HH:mm" */
function dateTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${toIsoDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const name = (p: Profile | undefined) => (p ? [p.firstName, p.lastName].filter(Boolean).join(" ") || null : null);

/** `patients` in table order; only their rows go into the other files. */
export function patientsZip(data: ApiExport, patients: Profile[], now: Date) {
  const byId = new Map(patients.map((p) => [p.id, p]));
  const mine = <T extends { patientId: string }>(rows: T[]) => rows.filter((r) => byId.has(r.patientId));
  // Every file starts with who the row belongs to.
  const who = <T extends { patientId: string }>(): Column<T>[] => [
    ["HN", (r) => byId.get(r.patientId)?.hn ?? null],
    ["ชื่อ-นามสกุล", (r) => name(byId.get(r.patientId))],
  ];

  const profileColumns: Column<Profile>[] = [
    ["HN", (p) => p.hn],
    ["ชื่อ", (p) => p.firstName],
    ["นามสกุล", (p) => p.lastName],
    // dashes keep the leading 0 (Excel drops it from a plain number)
    ["เบอร์มือถือ", (p) => formatPhone(p.phone)],
    ["วันเกิด", (p) => p.birthDate],
    ["อายุ (ปี)", (p) => (p.birthDate ? ageInYears(fromIsoDate(p.birthDate), now) : null)],
    ["น้ำหนักก่อนตั้งครรภ์ (กก.)", (p) => p.prepregWeightKg],
    ["ส่วนสูง (ซม.)", (p) => p.heightCm],
    ["BMI", (p) => (p.prepregWeightKg && p.heightCm ? calcBmi(p.prepregWeightKg, p.heightCm) : null)],
    ["กำหนดคลอด (EDD)", (p) => p.edd],
    ["อายุครรภ์ (สัปดาห์+วัน)", (p) => gaText(p.edd, now)],
    ["ประเภทเบาหวาน", (p) => (p.diabetesType ? DIABETES_CHIP[p.diabetesType].label : null)],
    ["วันที่วินิจฉัย", (p) => p.diagnosedAt],
    ["โรคร่วม", (p) => (p.comorbidities.length ? comorbidityLabels(p.comorbidities, p.comorbidityOther).join(", ") : null)],
    ["แพ้ยา", (p) => p.drugAllergies],
    ["แผนการรักษา", (p) => labels(p.treatmentPlans, TREATMENT_PLANS)],
  ];

  type Reading = ApiExport["readings"][number];
  const readingColumns: Column<Reading>[] = [
    ...who<Reading>(),
    ["วันที่", (r) => r.date],
    ["มื้อ", (r) => MEAL_LABEL[r.meal]],
    ["ช่วงตรวจ", (r) => TYPE_LABEL[r.testType]],
    ["เวลาที่ตรวจ", (r) => r.time],
    ["ค่าน้ำตาล (mg/dL)", (r) => r.value],
    ["อาหาร", (r) => r.food],
    ["หมายเหตุ", (r) => r.note],
    ["บันทึกเมื่อ", (r) => dateTime(r.createdAt)],
    ["แก้ไขล่าสุด", (r) => dateTime(r.updatedAt)],
  ];

  type Threshold = ApiExport["thresholds"][number];
  const thresholdColumns: Column<Threshold>[] = [
    ...who<Threshold>(),
    ["ช่วงตรวจ", (t) => TYPE_LABEL[t.testType]],
    ["ต่ำสุด (mg/dL)", (t) => t.min],
    ["สูงสุด (mg/dL)", (t) => t.max],
    ["รวมค่าสูงสุดในเกณฑ์", (t) => (t.maxInclusive ? "ใช่" : "ไม่ใช่")],
    ["แก้ไขล่าสุด", (t) => dateTime(t.updatedAt)],
  ];

  type Plan = ApiExport["testPlans"][number];
  const planColumns: Column<Plan>[] = [
    ...who<Plan>(),
    ["ใช้ตั้งแต่", (t) => t.effectiveFrom],
    ["ลำดับการตรวจที่หมุนเวียน", (t) => t.rotation.map((x) => TYPE_LABEL[x]).join(" → ")],
  ];

  // Number each patient's prescriptions 1, 2, … (oldest first) so items of one prescription group together.
  type Rx = ApiExport["prescriptions"][number];
  const rxNumber = new Map<string, number>();
  const perPatient = new Map<string, number>();
  for (const r of mine(data.prescriptions)) {
    if (rxNumber.has(r.prescriptionId)) continue;
    const n = (perPatient.get(r.patientId) ?? 0) + 1;
    perPatient.set(r.patientId, n);
    rxNumber.set(r.prescriptionId, n);
  }
  const rxColumns: Column<Rx>[] = [
    ...who<Rx>(),
    ["คำสั่งยาครั้งที่", (r) => rxNumber.get(r.prescriptionId) ?? null],
    ["วันที่สั่ง", (r) => r.prescribedAt],
    ["เริ่มใช้", (r) => r.effectiveFrom],
    ["แพทย์", (r) => r.doctor],
    ["อินซูลิน", (r) => r.insulin],
    ["ชนิด", (r) => r.kind],
    ["ขนาด (ยูนิต)", (r) => r.doseUnits],
    ["ช่วงเวลาฉีด", (r) => r.injectTimeLabel],
    ["เวลาฉีด", (r) => r.injectTime],
    ["ตำแหน่งฉีด", (r) => r.injectSite],
    ["หมายเหตุ", (r) => r.note],
  ];

  return zip(
    [
      { name: "1-patients.csv", text: csv(profileColumns, patients) },
      { name: "2-glucose-readings.csv", text: csv(readingColumns, mine(data.readings)) },
      { name: "3-glucose-thresholds.csv", text: csv(thresholdColumns, mine(data.thresholds)) },
      { name: "4-test-plans.csv", text: csv(planColumns, mine(data.testPlans)) },
      { name: "5-prescriptions.csv", text: csv(rxColumns, mine(data.prescriptions)) },
    ],
    now,
  );
}

/** Saves the file without sending it anywhere. */
export function download(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

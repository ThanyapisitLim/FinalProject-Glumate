"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, DownloadIcon, SearchIcon } from "@/components/icons";
import { DASH_WIDTH, DiabetesChip, Pill, dashInput, secondaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";
import { getPatientsExport } from "@/lib/doctor/api";
import { download, patientsZip } from "@/lib/doctor/csv";
import { usePatients, type PatientRow } from "@/lib/doctor/data";
import { DIABETES_CHIP, fullName, gaText, gestationalAge } from "@/lib/doctor/derive";
import { cx, formatDateYear, formatPhone, fromIsoDate, toIsoDate } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { AddPatientButton, EditPatientButton } from "./add-patient-dialog";
import { LinkRequests } from "./link-requests";

type SortValue = string | number | null;
type Column = {
  key: string;
  label: string;
  value: (p: PatientRow, now: Date) => SortValue;
  /** direction of the first click: most messages first */
  firstDir?: -1;
};

/** Every column sorts; empty values (nothing sent yet) always go last. */
const COLUMNS: Column[] = [
  { key: "hn", label: "HN", value: (p) => p.hn },
  { key: "name", label: "ชื่อผู้ป่วย", value: (p) => fullName(p) },
  {
    key: "ga",
    label: "อายุครรภ์",
    value: (p, now) => {
      const ga = gestationalAge(p.edd, now);
      return ga ? ga.weeks * 7 + ga.days : null;
    },
  },
  { key: "type", label: "ประเภทเบาหวาน", value: (p) => (p.diabetesType ? DIABETES_CHIP[p.diabetesType].label : null) },
  { key: "followUp", label: "ติดตามล่าสุด", value: (p) => p.lastFollowUp },
  { key: "lastReading", label: "ส่ง glucose ล่าสุด", value: (p) => p.lastReadingDate },
  { key: "unread", label: "ข้อความที่ค้าง", value: (p) => p.unread, firstDir: -1 },
  { key: "status", label: "สถานะ", value: (p) => (p.disabled ? "ปิดใช้งาน" : "ใช้งาน") },
];

/** null = not sorted: the list keeps its normal order */
type Sort = { key: string; dir: 1 | -1 } | null;

function compare(a: SortValue, b: SortValue, dir: 1 | -1) {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return (a - b) * dir;
  return String(a).localeCompare(String(b), "th") * dir;
}

export function PatientList() {
  use(browser("The doctor's patients are loaded in the browser with the session cookie."));
  const all = usePatients();
  const now = new Date(useNow(60_000));
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const column = sort && COLUMNS.find((c) => c.key === sort.key);
  const qDigits = q.replace(/\D/g, "");
  const matches = (p: PatientRow) =>
    !q ||
    p.hn.toLowerCase().includes(q) ||
    fullName(p).toLowerCase().includes(q) ||
    (qDigits !== "" && p.phone.includes(qDigits));
  // Added by the clinic but not registered yet: on top, newest first (the order the API gives).
  const waiting = all.filter((p) => !p.registered && matches(p));
  const shown = all
    .filter((p) => p.registered && matches(p))
    .toSorted((a, b) =>
      sort && column
        ? compare(column.value(a, now), column.value(b, now), sort.dir) || compare(fullName(a), fullName(b), 1)
        : 0,
    );

  return (
    <div className={cx(DASH_WIDTH, "py-8 md:py-10")}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-baseline gap-3 text-[28px] leading-tight font-bold text-ink md:text-[32px]">
          ผู้ป่วยของฉัน
          <span className="text-[18px] font-normal text-muted">{all.length} คน</span>
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton rows={[...waiting, ...shown]} now={now} />
          <AddPatientButton
            onAdded={(hn) => {
              setQuery("");
              setJustAdded(hn);
            }}
          />
        </div>
      </div>

      <LinkRequests />

      <div className="mt-6">
        <label className="relative block w-full max-w-[520px]">
          <span className="sr-only">ค้นหา</span>
          <SearchIcon size={22} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหา HN หรือชื่อผู้ป่วย"
            className={cx(dashInput, "pl-12")}
          />
        </label>
      </div>

      <div className="mt-4 overflow-x-auto rounded-[22px] bg-surface shadow-card">
        <table className="w-full min-w-[960px] border-collapse text-left">
          <thead>
            <tr className="border-b border-divider bg-tint-1/60 text-[14px] text-muted">
              {COLUMNS.map((c) => {
                const active = sort?.key === c.key;
                const first = c.firstDir ?? 1;
                const Arrow = sort?.dir === -1 ? ArrowDownIcon : ArrowUpIcon;
                // Each click: first direction → the other direction → not sorted.
                const next: Sort = !active ? { key: c.key, dir: first } : sort.dir === first ? { key: c.key, dir: -first as 1 | -1 } : null;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                    className="px-2 py-2 font-bold first:pl-4"
                  >
                    <button
                      type="button"
                      onClick={() => setSort(next)}
                      className={cx(
                        "flex items-center gap-1 rounded-lg px-2 py-2 text-left whitespace-nowrap transition hover:bg-tint-2 hover:text-ink focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none",
                        active && "text-accent",
                      )}
                    >
                      {c.label}
                      <Arrow size={15} strokeWidth={2.4} className={cx("shrink-0", !active && "opacity-0")} />
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="w-12">
                <span className="sr-only">เปิด</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {waiting.map((p) => (
              <InvitedRow key={p.id} patient={p} highlight={p.hn === justAdded} />
            ))}
            {shown.map((p) => (
              <Row key={p.id} patient={p} now={now} onOpen={() => router.push(`/doctor/patients/${p.id}`)} />
            ))}
          </tbody>
        </table>
        {shown.length + waiting.length === 0 ? <p className="p-10 text-center text-[16px] text-muted">ไม่พบผู้ป่วยที่ค้นหา</p> : null}
      </div>
    </div>
  );
}

/**
 * Exports the patients in the table (the current search and sort, waiting patients first): a ZIP with
 * one CSV per table (profile, glucose, thresholds, test plans, prescriptions), fetched when clicked.
 */
function ExportButton({ rows, now }: { rows: PatientRow[]; now: Date }) {
  const [busy, setBusy] = useState(false);
  const exportCsv = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await getPatientsExport();
      const byId = new Map(data.patients.map((p) => [p.id, p]));
      const profiles = rows.flatMap((r) => byId.get(r.id) ?? []);
      download(`glumate-export-${toIsoDate(now)}.zip`, patientsZip(data, profiles, now));
    } catch (err) {
      window.alert(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      disabled={busy || rows.length === 0}
      onClick={exportCsv}
      className={cx(secondaryBtn, "disabled:pointer-events-none disabled:opacity-50")}
    >
      <DownloadIcon size={20} strokeWidth={2.2} />
      {busy ? "กำลังเตรียมไฟล์…" : "Export CSV"}
    </button>
  );
}

/** Disabled patients (changed on the patient's settings page): the whole row in grey. */
const DISABLED_ROW = "bg-tint-1/40 [&>td]:opacity-60 [&>td]:grayscale";

/** Read only here; the switch is on the patient's ตั้งค่าผู้ป่วย page. */
function StatusPill({ disabled }: { disabled: boolean }) {
  return disabled ? (
    <Pill className="bg-tint-2 text-muted">ปิดใช้งาน</Pill>
  ) : (
    <Pill className="bg-ok-bg text-ok">ใช้งาน</Pill>
  );
}

/** Added by the clinic; nothing to show until the patient signs in and registers. */
function InvitedRow({ patient: p, highlight }: { patient: PatientRow; highlight: boolean }) {
  const dash = <span className="text-muted">–</span>;
  return (
    <tr
      className={cx(
        "border-b border-divider text-[16px] last:border-0",
        highlight && "bg-ok-bg/50",
        p.disabled && DISABLED_ROW,
      )}
    >
      <td className="px-4 py-5 pl-6 text-muted tabular-nums">{p.hn}</td>
      <td className="px-4 py-5">
        <Pill className="bg-notice-bg text-notice">รอผู้ป่วยลงทะเบียน</Pill>
        <span className="mt-1 block text-[14px] text-muted tabular-nums">{formatPhone(p.phone)}</span>
      </td>
      <td className="px-4 py-5">{dash}</td>
      <td className="px-4 py-5">{dash}</td>
      <td className="px-4 py-5">{dash}</td>
      <td className="px-4 py-5 text-muted">ยังไม่เคยส่ง</td>
      <td className="px-4 py-5">{dash}</td>
      <td className="px-4 py-5">
        <StatusPill disabled={p.disabled} />
      </td>
      <td className="pr-4 text-right">
        <EditPatientButton patient={p} />
      </td>
    </tr>
  );
}

function Row({ patient: p, now, onOpen }: { patient: PatientRow; now: Date; onOpen: () => void }) {
  const last = p.lastReadingDate;
  const unread = p.unread;
  const ga = gaText(p.edd, now);
  const href = `/doctor/patients/${p.id}`;
  const dash = <span className="text-muted">–</span>;
  return (
    <tr
      onClick={onOpen}
      className={cx(
        "cursor-pointer border-b border-divider text-[16px] last:border-0 hover:bg-tint-1/50",
        p.disabled && DISABLED_ROW,
      )}
    >
      <td className="px-4 py-5 pl-6 text-muted tabular-nums">{p.hn}</td>
      <td className="px-4 py-5">
        <Link href={href} onClick={(e) => e.stopPropagation()} className="font-bold whitespace-nowrap text-ink hover:text-accent">
          {fullName(p)}
        </Link>
      </td>
      <td className="px-4 py-5 whitespace-nowrap">{ga ? `${ga} สัปดาห์` : dash}</td>
      <td className="px-4 py-5">{p.diabetesType ? <DiabetesChip type={p.diabetesType} /> : dash}</td>
      <td className="px-4 py-5 whitespace-nowrap">
        {p.lastFollowUp ? formatDateYear(new Date(p.lastFollowUp)) : dash}
      </td>
      <td className="px-4 py-5 whitespace-nowrap">
        {last ? formatDateYear(fromIsoDate(last)) : <span className="text-muted">ยังไม่เคยส่ง</span>}
      </td>
      <td className="px-4 py-5 whitespace-nowrap">
        {unread ? (
          <Link
            href={`${href}/chat`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-2 rounded-full bg-missed px-3 py-1 text-[14px] font-bold text-white hover:bg-[#B81D26]"
          >
            {unread} ข้อความ · ตอบ
          </Link>
        ) : (
          <span className="text-muted">–</span>
        )}
      </td>
      <td className="px-4 py-5">
        <StatusPill disabled={p.disabled} />
      </td>
      <td className="pr-4 text-muted">
        <ChevronRightIcon size={22} />
      </td>
    </tr>
  );
}


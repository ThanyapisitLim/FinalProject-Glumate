"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { use } from "react";
import { browser } from "react-dom";
import { useNow } from "@/lib/use-now";
import { usePatient, type DoctorPatient } from "@/lib/doctor/data";
import { ageOf, fullName, initialOf, unreadCount } from "@/lib/doctor/derive";
import { cx } from "@/lib/format";
import {
  ChartIcon,
  ChatIcon,
  ChevronLeftIcon,
  DashboardIcon,
  GridIcon,
  SyringeIcon,
} from "../icons";
import { Avatar, CountBadge } from "./ui";

const SECTIONS = [
  { path: "", label: "ภาพรวม", Icon: DashboardIcon },
  { path: "/logbook", label: "ตารางน้ำตาล", Icon: GridIcon },
  { path: "/trend", label: "กราฟแนวโน้ม", Icon: ChartIcon },
  { path: "/chat", label: "สนทนา", Icon: ChatIcon },
  { path: "/meds", label: "ประวัติยา", Icon: SyringeIcon },
] as const;

/** Loads the patient in the URL (suspends). null = not found or not this doctor's patient. */
export function usePatientParam(params: Promise<{ id: string }>) {
  use(browser("The doctor's data is loaded in the browser with the session cookie."));
  const { id } = use(params);
  return usePatient(id);
}

export function PatientNotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-[18px] font-bold text-ink">ไม่พบผู้ป่วยนี้</p>
      <Link href="/doctor" className="mt-4 inline-block font-bold text-accent hover:underline">
        กลับไปรายชื่อผู้ป่วย
      </Link>
    </div>
  );
}

export function PatientSidebar({ params }: { params: Promise<{ id: string }> }) {
  const patient = usePatientParam(params);
  const path = usePathname();
  if (!patient) return <BackLink />;
  return (
    <aside className="lg:sticky lg:top-[100px] lg:self-start">
      <BackLink />
      <div className="mt-4 rounded-[22px] bg-surface p-4 shadow-card lg:p-5">
        <PatientCard patient={patient} />
        <nav
          aria-label="ข้อมูลผู้ป่วย"
          className="-mx-1 mt-4 flex gap-1 overflow-x-auto border-t border-divider px-1 pt-4 lg:flex-col lg:overflow-visible"
        >
          {SECTIONS.map(({ path: sub, label, Icon }) => {
            const href = `/doctor/patients/${patient.id}${sub}`;
            const active = sub === "" ? path === href : path === href || path.startsWith(`${href}/`);
            const unread = sub === "/chat" ? unreadCount(patient) : 0;
            return (
              <Link
                key={sub}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-12 shrink-0 items-center gap-3 rounded-[14px] px-4 text-[16px] whitespace-nowrap transition",
                  active ? "bg-tint-3 font-bold text-accent" : "text-body hover:bg-tint-1",
                )}
              >
                <Icon size={22} />
                <span className="flex-1">{label}</span>
                <CountBadge n={unread} />
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

function BackLink() {
  return (
    <Link
      href="/doctor"
      className="inline-flex h-10 items-center gap-1 text-[16px] font-bold text-accent hover:text-accent-hover"
    >
      <ChevronLeftIcon size={20} strokeWidth={2.2} />
      ผู้ป่วยทั้งหมด
    </Link>
  );
}

function PatientCard({ patient }: { patient: DoctorPatient }) {
  const age = ageOf(patient, new Date(useNow(60_000)));
  return (
    <div className="flex items-center gap-3">
      <Avatar text={initialOf(patient)} className="size-16 text-[24px]" />
      <div className="min-w-0">
        <p className="truncate text-[20px] font-bold text-ink">{fullName(patient)}</p>
        <p className="text-[15px] text-muted">
          HN {patient.hn}
          {age !== null ? ` · ${age} ปี` : ""}
        </p>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { logout } from "@/lib/api";
import { forgetDevice, startDemo } from "@/lib/auth";
import type { Patient } from "@/lib/patient";
import { makeOtpRef, setPendingLogin } from "@/lib/storage";

const DEMO = { hn: "6701234", phone: "0812345678" };

/** Fictional demo patient (handoff §9). */
function demoPatient(): Patient {
  const now = new Date().toISOString();
  return {
    hn: DEMO.hn,
    firstName: "นภัส",
    lastName: "ใจงาม",
    dob: "14/03/2538",
    prepregWeightKg: "62",
    heightCm: "158",
    gaWeeks: "30",
    gaDays: "2",
    gaRecordedAt: now,
    edd: "01/08/2569",
    diabetesType: "gdm_a2",
    diagnosedAt: "02/04/2569",
    comorbidities: ["hypertension"],
    drugAllergies: "แพ้ Penicillin (ผื่นขึ้น)",
    treatmentPlans: ["diet", "insulin"],
    consentAt: now,
  };
}

type Shortcut = { page: string; title: string; detail: string; go: () => string };

const SHORTCUTS: Shortcut[] = [
  {
    page: "1",
    title: "เข้าสู่ระบบ",
    detail: "เริ่มใหม่จากศูนย์ (ล้างข้อมูลในเครื่องก่อน)",
    go: () => {
      forgetDevice();
      return "/login";
    },
  },
  {
    page: "2",
    title: "กรอก OTP",
    detail: "ดูหน้าจออย่างเดียว ถ้าจะ login จริงให้เริ่มที่หน้าเข้าสู่ระบบ",
    go: () => {
      forgetDevice();
      setPendingLogin({ ...DEMO, challengeId: "demo", ref: makeOtpRef(), sentAt: Date.now() });
      return "/otp";
    },
  },
  {
    page: "3",
    title: "ลงทะเบียน (ผู้ใช้ใหม่)",
    detail: "ฟอร์มว่าง เหมือนเข้าครั้งแรก",
    go: () => {
      startDemo(DEMO.hn, null);
      return "/register";
    },
  },
  {
    page: "3",
    title: "ข้อมูลผู้ป่วย (แก้ไข)",
    detail: "ฟอร์มที่กรอกข้อมูลตัวอย่างไว้แล้ว",
    go: () => {
      startDemo(DEMO.hn, demoPatient());
      return "/register";
    },
  },
  ...(
    [
      ["4", "หน้าหลัก", "/home"],
      ["5", "ตารางบันทึกน้ำตาล", "/logbook"],
      ["6", "บันทึกค่าน้ำตาล", "/record"],
      ["7", "กราฟ", "/graph"],
      ["8", "ยาจากคุณหมอ", "/meds"],
      ["8.1", "รายละเอียดคำสั่งยา", "/meds/rx-3"],
      ["–", "ตั้งค่า", "/settings"],
      ["9", "คุยกับคุณหมอ", "/chat"],
      ["10", "ข้อความใหม่", "/chat/new"],
    ] as const
  ).map(([page, title, path]) => ({
    page,
    title,
    detail: "ล็อกอินเป็นคุณนภัส พร้อมข้อมูลตัวอย่าง",
    go: () => {
      startDemo(DEMO.hn, demoPatient());
      return path;
    },
  })),
];

export function DevLauncher() {
  const router = useRouter();
  const [cleared, setCleared] = useState(false);

  return (
    <main className="mx-auto w-full max-w-[560px] px-4 pt-10 pb-16 md:pt-16">
      <div className="flex items-center gap-3">
        <Logo size={44} />
        <div>
          <h1 className="text-[22px] font-bold text-ink">ทางลัดสำหรับเช็ค UI</h1>
          <p className="text-[14px] text-muted">ใช้ได้เฉพาะตอน dev · ข้อมูลทั้งหมดเป็นข้อมูลสมมติ</p>
        </div>
      </div>

      <ul className="mt-8 space-y-3">
        {SHORTCUTS.map((s) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => router.push(s.go())}
              className="flex w-full items-center gap-4 rounded-[20px] bg-surface p-4 text-left shadow-card transition hover:bg-tint-1 focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-[15px] font-bold text-on-primary">
                {s.page}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-ink">{s.title}</span>
                <span className="block text-[14px] text-muted">{s.detail}</span>
              </span>
              <span aria-hidden="true" className="text-[20px] text-muted">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => {
          forgetDevice();
          logout().catch(() => {}); // backend may not be running while checking UI
          setCleared(true);
        }}
        className="mt-6 h-11 w-full rounded-[14px] border-[1.5px] border-line text-[15px] font-semibold text-muted transition hover:border-accent hover:text-accent"
      >
        {cleared ? "ล้างแล้ว ✓" : "ล้างข้อมูลในเครื่อง (ออกจากระบบ)"}
      </button>

      <p className="mt-6 text-[13px] leading-relaxed text-muted">
        เช็คขนาด iPad: เปิด DevTools → Toggle device toolbar (⌘⇧M) แล้วเลือก iPad / iPad Pro
        หรือหมุนจอเป็นแนวนอนเพื่อดู layout แถบเมนูซ้าย
      </p>
    </main>
  );
}

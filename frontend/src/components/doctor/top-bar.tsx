"use client";

import Link from "next/link";
import { Suspense, use, useEffect } from "react";
import { browser } from "react-dom";
import { setSignedInDoctor } from "@/lib/doctor/data";
import { signOut, useSignedInDoctor } from "@/lib/doctor/session";
import { Logo } from "../logo";


export function TopBar() {
  return (
    <header className="sticky top-0 z-20 border-b border-divider bg-surface">
      <div className="mx-auto flex h-[76px] w-full max-w-[1320px] items-center gap-3 px-4 md:gap-6 md:px-8 lg:px-10">
        <Link href="/doctor" className="flex shrink-0 items-center gap-3">
          <Logo size={44} />
          <span className="hidden leading-tight sm:block">
            <span className="block text-[20px] font-bold text-ink">Glumate</span>
            <span className="block text-[13px] text-muted">สำหรับแพทย์</span>
          </span>
        </Link>
        <Suspense fallback={null}>
          <DoctorMenu />
        </Suspense>
      </div>
    </header>
  );
}

/**
 * The signed-in doctor's name. Checking the session here (not around the whole layout) keeps the rest of
 * the page rendering; an invalid session is sent to /doctor/login (lib/doctor/session.ts).
 */
function DoctorMenu() {
  use(browser("The doctor's session is checked from the browser."));
  const doctor = useSignedInDoctor();
  useEffect(() => {
    if (doctor) setSignedInDoctor({ name: doctor.name, email: doctor.email });
  }, [doctor]);
  if (!doctor) return null;
  return (
    <div className="ml-auto flex items-center gap-3">
      <span className="hidden text-[16px] font-bold text-ink md:block">{doctor.name}</span>
      <button
        type="button"
        onClick={signOut}
        className="ml-1 rounded-lg px-2 py-2 text-[15px] font-bold text-accent hover:text-accent-hover md:ml-3"
      >
        ออกจากระบบ
      </button>
    </div>
  );
}

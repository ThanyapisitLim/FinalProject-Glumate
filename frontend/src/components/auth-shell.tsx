import type { ReactNode } from "react";
import { Logo } from "./logo";
import { T } from "./t";

/**
 * Layout for the sign-in steps.
 * Phones: full-screen white page (each step renders its own mobile header).
 * iPad and up: a centred card with a pink brand panel on the left and the step on the right.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col bg-surface md:items-center md:justify-center md:bg-tint-3 md:p-10">
      <div className="flex flex-1 flex-col md:w-full md:max-w-[920px] md:flex-none md:flex-row md:overflow-hidden md:rounded-[32px] md:bg-surface md:shadow-[0_16px_48px_rgba(120,40,80,0.10)]">
        <BrandPanel />
        <div className="flex flex-1 flex-col md:min-h-[620px] md:min-w-0">{children}</div>
      </div>
    </main>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden w-[42%] shrink-0 flex-col overflow-hidden bg-primary-surface p-8 md:flex min-[900px]:p-10 lg:p-12">
      <Logo size={72} />
      <p className="relative mt-8 text-[26px] leading-[1.3] font-bold text-on-primary min-[900px]:text-[32px] lg:text-[36px]">
        <T>ดูแลน้ำตาล</T>
        <br />
        <T>ระหว่างตั้งครรภ์</T>
      </p>
      <p className="relative mt-4 max-w-[280px] text-[16px] leading-relaxed text-on-primary/75">
        <T>บันทึกค่าน้ำตาลทุกวัน ทีมแพทย์ติดตามได้ระหว่างรอนัด</T>
      </p>
      {/* soft decorative drop */}
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-20 size-[320px] text-primary opacity-40"
      >
        <path
          d="M50 12C50 12 22 44 22 62C22 78 34.5 90 50 90C65.5 90 78 78 78 62C78 44 50 12 50 12Z"
          fill="currentColor"
        />
      </svg>
      <p className="relative mt-auto text-[13px] font-semibold tracking-wide text-on-primary/60">
        GLUMATE
      </p>
    </aside>
  );
}

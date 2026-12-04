"use client";

import Link from "next/link";
import { use, useId, type ReactNode } from "react";
import { browser } from "react-dom";
import { ChatIcon, ChevronRightIcon, UserIcon } from "@/components/icons";
import { SignOutButton } from "@/components/sign-out-button";
import { CONTENT_WIDTH } from "@/components/ui";
import { hasUnreadChat } from "@/lib/db";
import { cx } from "@/lib/format";
import { useRequirePatient } from "@/lib/use-require-patient";
import { useDb } from "@/lib/use-storage";

export function SettingsView() {
  use(browser("The session is loaded in the browser and kept in memory."));
  const { patient } = useRequirePatient();
  const unread = hasUnreadChat(useDb());
  const name = [patient.firstName, patient.lastName].filter(Boolean).join(" ");

  return (
    <>
      <header className="rounded-b-[28px] bg-primary-surface pt-[calc(28px+env(safe-area-inset-top))] pb-7 md:rounded-b-[36px] md:pt-[calc(40px+env(safe-area-inset-top))] md:pb-9">
        <div className={cx(CONTENT_WIDTH, "flex items-center gap-4 px-5 md:px-8")}>
          <span className="grid size-[60px] shrink-0 place-items-center rounded-full bg-surface text-accent shadow-card">
            <UserIcon size={28} />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-bold text-on-primary md:text-[26px]">
              {name || "ตั้งค่า"}
            </h1>
            <p className="truncate text-[15px] text-on-primary/80">HN {patient.hn}</p>
          </div>
        </div>
      </header>

      <div className={cx(CONTENT_WIDTH, "space-y-6 px-4 pt-5 md:px-8 md:pt-7")}>
        <Category title="การดูแล">
          <MenuRow href="/chat" icon={<ChatIcon size={22} />} label="คุยกับคุณหมอ" unread={unread} />
        </Category>

        <Category title="บัญชี">
          <MenuRow href="/register" icon={<UserIcon size={22} />} label="แก้ไขข้อมูลผู้ใช้งาน" />
        </Category>

        <SignOutButton />
      </div>
    </>
  );
}

function Category({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 px-1 text-[15px] font-semibold text-muted">
        {title}
      </h2>
      <div className="divide-y divide-divider overflow-hidden rounded-[22px] bg-surface shadow-card md:rounded-[24px]">
        {children}
      </div>
    </section>
  );
}

function MenuRow({
  href,
  icon,
  label,
  unread,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  unread?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[64px] items-center gap-4 px-4 py-3 transition hover:bg-tint-1/60 focus-visible:bg-tint-1 focus-visible:outline-none md:px-6"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint-3 text-accent">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-[16px] font-bold text-ink md:text-[17px]">{label}</span>
      {unread ? (
        <span className="size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="มีข้อความใหม่" />
      ) : null}
      <ChevronRightIcon size={20} className="shrink-0 text-muted" />
    </Link>
  );
}

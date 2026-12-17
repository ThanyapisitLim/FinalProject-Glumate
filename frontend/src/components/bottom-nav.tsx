"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useChatUnread } from "@/lib/chat";
import { cx } from "@/lib/format";
import {
  ChatIcon,
  GridIcon,
  HomeIcon,
  SettingsIcon,
  SyringeIcon,
} from "./icons";
import { Logo } from "./logo";
import { useT } from "./t";

// "บันทึกน้ำตาล" sits in the middle: it's used most and is easiest to reach with a thumb.
// The graph opens from the top right of "บันทึกน้ำตาล".
// `short` is used on very narrow phones (< 360px, e.g. a folded Galaxy Fold).
// `en` overrides the English when en.ts already uses that Thai word for something else.
const TABS = [
  { href: "/home", label: "หน้าหลัก", short: "หน้าหลัก", Icon: HomeIcon },
  { href: "/meds", label: "ยา", short: "ยา", Icon: SyringeIcon },
  { href: "/logbook", label: "บันทึกน้ำตาล", short: "บันทึก", Icon: GridIcon },
  { href: "/chat", label: "ข้อความ", short: "ข้อความ", en: "Messages", Icon: ChatIcon },
  // The patient profile is inside.
  { href: "/settings", label: "ตั้งค่า", short: "ตั้งค่า", Icon: SettingsIcon },
] as const;

type IsActive = (href: string) => boolean;

/**
 * Phones and iPad portrait: floating tab bar.
 * iPad landscape and desktop: left sidebar.
 * Phones held sideways: compact left rail (a bottom bar would cover too much of a short screen).
 */
export function AppNav() {
  // On dynamic routes (e.g. /meds/[id]) the pathname is only known at request time,
  // so the prerendered shell shows the nav with no tab highlighted.
  return (
    <Suspense fallback={<Navs isActive={() => false} />}>
      <NavsForPath />
    </Suspense>
  );
}

function NavsForPath() {
  const pathname = usePathname();
  return (
    <Navs
      isActive={(href) =>
        pathname === href ||
        pathname.startsWith(`${href}/`) ||
        (href === "/logbook" && pathname === "/graph")
      }
    />
  );
}

function Navs({ isActive }: { isActive: IsActive }) {
  return (
    <>
      <BottomNav isActive={isActive} />
      <SideNav isActive={isActive} />
    </>
  );
}

/** Dot on "ข้อความ" while there is a new message from the doctor. */
function UnreadDot({ href, className }: { href: string; className: string }) {
  const t = useT();
  const unread = useChatUnread();
  if (href !== "/chat" || !unread) return null;
  return (
    <span
      role="img"
      aria-label={t("มีข้อความใหม่")}
      className={cx("size-2.5 rounded-full bg-accent ring-2 ring-surface", className)}
    />
  );
}

type Translate = ReturnType<typeof useT>;

/** The tab's name in the current language. */
function tabName(t: Translate, { label, en }: { label: string; en?: string }) {
  const english = t("ตั้งค่า") !== "ตั้งค่า";
  return english && en ? en : t(label);
}

function TabLabel({ label: thaiLabel, short: thaiShort, en }: { label: string; short: string; en?: string }) {
  const t = useT();
  const label = tabName(t, { label: thaiLabel, en });
  // Every English label is short enough for narrow phones.
  const short = label === thaiLabel ? thaiShort : label;
  if (label === short) return <>{label}</>;
  return (
    <>
      <span className="max-[359px]:hidden">{label}</span>
      <span className="min-[360px]:hidden">{short}</span>
    </>
  );
}

function BottomNav({ isActive }: { isActive: IsActive }) {
  const t = useT();
  return (
    <nav
      aria-label={t("เมนูหลัก")}
      className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[430px] px-4 pb-[calc(14px+env(safe-area-inset-bottom))] max-[359px]:px-2 md:max-w-[600px] md:pb-[calc(20px+env(safe-area-inset-bottom))] lg:hidden land:hidden"
    >
      <ul className="grid h-16 grid-cols-5 rounded-[22px] bg-surface shadow-nav md:h-[72px] md:rounded-[24px]">
        {TABS.map(({ href, Icon, ...names }) => {
          const active = isActive(href);
          return (
            <li key={href} className="relative min-w-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex h-full flex-col items-center justify-end gap-1 rounded-[18px] pb-2 text-[11px] leading-tight text-muted focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none md:pb-2.5 md:text-[13px]"
              >
                {active ? (
                  <>
                    {/* raised bubble */}
                    <span className="absolute -top-[22px] left-1/2 grid size-[70px] -translate-x-1/2 animate-tab-pop place-items-center rounded-full bg-surface shadow-[0_-6px_14px_-8px_rgba(120,40,80,0.18)] max-[359px]:size-[62px]">
                      <span className="grid size-[50px] place-items-center rounded-full bg-primary text-on-primary max-[359px]:size-[44px]">
                        <Icon size={24} strokeWidth={2} />
                      </span>
                    </span>
                    <span className="relative animate-rise font-bold whitespace-nowrap text-accent-hover">
                      <TabLabel {...names} />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="relative">
                      <Icon size={22} />
                      <UnreadDot href={href} className="absolute -top-1 -right-1.5" />
                    </span>
                    <span className="whitespace-nowrap">
                      <TabLabel {...names} />
                    </span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SideNav({ isActive }: { isActive: IsActive }) {
  const t = useT();
  // Full sidebar (lg) or icon rail with small labels (land).
  const item =
    "flex items-center rounded-2xl transition focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none lg:h-12 lg:gap-3 lg:px-4 lg:text-[16px] land:flex-col land:justify-center land:gap-0.5 land:px-1 land:py-1.5 land:text-[11px] land:leading-tight";

  return (
    <nav
      aria-label={t("เมนูหลัก")}
      className="fixed inset-y-0 left-0 z-20 hidden flex-col overflow-y-auto border-r border-divider bg-surface lg:flex lg:w-[248px] lg:px-4 lg:pt-[calc(28px+env(safe-area-inset-top))] lg:pb-[calc(20px+env(safe-area-inset-bottom))] land:flex land:w-[calc(84px+env(safe-area-inset-left))] land:py-2 land:pr-1.5 land:pl-[calc(6px+env(safe-area-inset-left))]"
    >
      <div className="flex items-center gap-3 px-2 land:hidden">
        <Logo size={40} />
        <span className="text-[20px] font-bold text-ink">Glumate</span>
      </div>

      <ul className="space-y-1.5 lg:mt-8 land:space-y-1">
        {TABS.map(({ href, Icon, ...names }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  item,
                  active
                    ? "bg-primary font-bold text-on-primary"
                    : "text-muted hover:bg-tint-1 hover:text-ink",
                )}
              >
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2 : 1.8} />
                  {active ? null : <UnreadDot href={href} className="absolute -top-1 -right-1.5" />}
                </span>
                <span className="text-center">{tabName(t, names)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BellIcon, CloseIcon } from "@/components/icons";
import { cx } from "@/lib/format";
import { t } from "@/lib/i18n";

export type NotifItem = {
  id: string;
  icon: ReactNode;
  tile: string;
  title: string;
  subtitle: string;
  href: string;
  unread: boolean;
  /** something the patient still has to do (a forgotten entry): counted on the bell like unread */
  todo?: boolean;
};

/** Bell for the home header: the badge counts unread and to-do items, a press opens them in a popup. */
export function NotificationBell({ items }: { items: NotifItem[] }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const count = items.filter((n) => n.unread || n.todo).length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count ? t("การแจ้งเตือน ({count} รายการใหม่)", { count }) : t("การแจ้งเตือน")}
        aria-haspopup="dialog"
        className="relative grid size-[46px] shrink-0 place-items-center rounded-full bg-surface text-accent shadow-card transition hover:text-accent-hover md:size-[52px]"
      >
        <BellIcon size={22} />
        {count ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[#E0242F] px-1 text-[12px] leading-none font-bold text-white ring-2 ring-surface"
          >
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </button>
      {open ? <NotificationsPopup items={items} onClosed={close} /> : null}
    </>
  );
}

/**
 * Mounted only while open. A fixed layer portaled to <body> rather than <dialog>.showModal(): the dialog
 * kept losing its modal state here and drew inside the header, under the "today" card.
 */
function NotificationsPopup({ items, onClosed }: { items: NotifItem[]; onClosed: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClosed();
    };
    document.addEventListener("keydown", onKey);
    // The page behind doesn't scroll while the popup is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [onClosed]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#2A1F2D]/40 p-4"
      // A tap on the backdrop closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClosed();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-popup-title"
        className="w-full max-w-[480px] animate-pop overflow-hidden rounded-[24px] bg-surface text-left text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-divider px-5 py-3 md:px-6">
          <h2 id="notif-popup-title" className="text-[19px] font-bold md:text-[20px]">
            {t("การแจ้งเตือน")}
          </h2>
          <button
            ref={closeButton}
            type="button"
            onClick={onClosed}
            aria-label={t("ปิด")}
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-tint-1 hover:text-ink"
          >
            <CloseIcon size={22} />
          </button>
        </div>
        {items.length ? (
          <ul className="max-h-[min(70dvh,560px)] divide-y divide-divider overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <NotificationRow n={n} onClick={onClosed} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-10 text-center text-[16px] text-muted">{t("ยังไม่มีการแจ้งเตือน")}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

function NotificationRow({ n, onClick }: { n: NotifItem; onClick: () => void }) {
  return (
    <Link
      href={n.href}
      onClick={onClick}
      className="flex min-h-[70px] items-center gap-4 px-4 py-3 transition hover:bg-tint-1/60 md:min-h-[82px] md:px-6"
    >
      <span
        className={cx(
          "grid size-10 shrink-0 place-items-center rounded-xl md:size-12 md:rounded-[14px]",
          n.tile,
        )}
      >
        {n.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold text-ink md:text-[17px]">
          {n.title}
        </span>
        <span className="mt-0.5 block text-[14px] text-muted md:text-[15px]">
          {n.subtitle}
        </span>
      </span>
      {n.unread ? (
        <span
          className="size-2.5 shrink-0 rounded-full bg-accent"
          aria-label={t("ยังไม่ได้อ่าน")}
        />
      ) : null}
    </Link>
  );
}

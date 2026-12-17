"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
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
  const bell = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const count = items.filter((n) => n.unread || n.todo).length;
  return (
    <>
      <button
        ref={bell}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count ? t("การแจ้งเตือน ({count} รายการใหม่)", { count }) : t("การแจ้งเตือน")}
        aria-haspopup="dialog"
        aria-expanded={open}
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
      {open ? <NotificationsPopup items={items} anchor={bell} onClosed={close} /> : null}
    </>
  );
}

/** Where the bell is on screen; the bubble hangs from it. */
function useAnchorRect(anchor: RefObject<HTMLElement | null>) {
  const [rect, setRect] = useState(() => anchor.current?.getBoundingClientRect() ?? null);
  useEffect(() => {
    const update = () => setRect(anchor.current?.getBoundingClientRect() ?? null);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [anchor]);
  return rect;
}

/** Space kept between the bubble and the screen edges */
const EDGE = 16;
/** Half the width of the bubble's tail */
const TAIL = 8;
/** Length of the bubble-out animation (globals.css) */
const LEAVE_MS = 200;

/**
 * Mounted only while open: a speech bubble that grows out of the bell and shrinks back into it.
 * A fixed layer portaled to <body> rather than <dialog>.showModal(): the dialog kept losing its
 * modal state here and drew inside the header, under the "today" card.
 */
function NotificationsPopup({
  items,
  anchor,
  onClosed,
}: {
  items: NotifItem[];
  anchor: RefObject<HTMLElement | null>;
  onClosed: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const rect = useAnchorRect(anchor);
  // Plays the shrink-back animation, then unmounts. The timer closes it even when no animation runs
  // (stale CSS, or the end event is missed), so the popup can never get stuck open.
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback(() => setLeaving(true), []);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onClosed, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving, onClosed]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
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
  }, [leave]);

  // Right edge lines up with the bell; the tail points at its middle.
  const right = rect ? Math.max(EDGE, window.innerWidth - rect.right) : EDGE;
  const top = rect ? rect.bottom + 12 : EDGE;
  const tailRight = rect ? rect.width / 2 - TAIL : 2 * EDGE;

  return createPortal(
    <div
      className={cx("fixed inset-0 z-50 bg-[#2A1F2D]/30", leaving ? "animate-fade-out" : "animate-fade-in")}
      // A tap on the backdrop closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) leave();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-popup-title"
        style={{
          top,
          right,
          width: `min(420px, calc(100vw - ${right + EDGE}px))`,
          transformOrigin: `calc(100% - ${tailRight + TAIL}px) -12px`,
        }}
        className={cx(
          "fixed rounded-[24px] bg-surface text-left text-ink shadow-[0_24px_64px_rgba(60,20,40,0.25)]",
          leaving ? "animate-bubble-out" : "animate-bubble-in",
        )}
      >
        {/* tail */}
        <span
          aria-hidden
          style={{ right: tailRight }}
          className="absolute -top-[7px] size-4 rotate-45 rounded-[3px] bg-surface"
        />
        <div className="relative flex items-center justify-between gap-4 border-b border-divider px-5 py-3 md:px-6">
          <h2 id="notif-popup-title" className="text-[19px] font-bold md:text-[20px]">
            {t("การแจ้งเตือน")}
          </h2>
          <button
            ref={closeButton}
            type="button"
            onClick={leave}
            aria-label={t("ปิด")}
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-tint-1 hover:text-ink"
          >
            <CloseIcon size={22} />
          </button>
        </div>
        {items.length ? (
          <ul
            style={{ maxHeight: `calc(100dvh - ${top + 80}px)` }}
            className="divide-y divide-divider overflow-y-auto rounded-b-[24px]"
          >
            {items.map((n, i) => (
              // One after another, as the bubble opens.
              <li key={n.id} className="animate-rise" style={{ animationDelay: `${120 + Math.min(i, 5) * 50}ms` }}>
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
